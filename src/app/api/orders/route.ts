import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { generateOrderNumber } from "@/lib/utils";
import { sendOrderConfirmationEmail } from "@/lib/email";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const paymentStatus = searchParams.get("paymentStatus");
    const customerId = searchParams.get("customerId");
    const orderType = searchParams.get("orderType");

    const where: any = {};
    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (customerId) where.customerId = customerId;
    if (orderType) where.orderType = orderType;

    const orders = await db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        customer: true,
        createdBy: { select: { id: true, name: true, role: true } },
        assignedDelivery: { select: { id: true, name: true, phone: true } },
        items: true,
        payments: true,
      },
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Fetch orders error:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      customerId,
      customerName,
      customerPhone,
      orderType, // WALK_IN or PHONE
      paymentMethod, // CASH, MPESA, CREDIT
      items, // [{ productId, quantity }]
      notes,
    } = await req.json();

    if (!customerName || !customerPhone || !items || !items.length) {
      return NextResponse.json({ error: "Customer info and order items are required" }, { status: 400 });
    }

    // Validate products & stock
    const productIds = items.map((i: any) => i.productId);
    const dbProducts = await db.product.findMany({
      where: { id: { in: productIds } },
    });

    let totalAmount = 0;
    const orderItemsData: Array<{
      productId: string;
      productName: string;
      unit: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }> = [];

    for (const item of items) {
      const p = dbProducts.find((prod) => prod.id === item.productId);
      if (!p) {
        return NextResponse.json({ error: `Product not found: ${item.productId}` }, { status: 400 });
      }
      if (p.stockQuantity < item.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${p.name}. Available: ${p.stockQuantity}` },
          { status: 400 }
        );
      }

      const itemTotal = p.sellingPrice * item.quantity;
      totalAmount += itemTotal;

      orderItemsData.push({
        productId: p.id,
        productName: p.name,
        unit: p.unit,
        quantity: item.quantity,
        unitPrice: p.sellingPrice,
        totalPrice: itemTotal,
      });
    }

    // Handle Credit Check
    let customer = null;
    if (customerId) {
      customer = await db.customer.findUnique({ where: { id: customerId } });
    }

    if (paymentMethod === "CREDIT") {
      if (!customer) {
        return NextResponse.json({ error: "Customer account required for credit orders" }, { status: 400 });
      }
      const availableCredit = customer.creditLimit - customer.creditBalance;
      if (totalAmount > availableCredit) {
        return NextResponse.json(
          {
            error: `Credit limit exceeded. Available credit: KES ${availableCredit.toLocaleString()}, Order Total: KES ${totalAmount.toLocaleString()}`,
          },
          { status: 400 }
        );
      }
    }

    const orderNumber = generateOrderNumber();
    const isPaid = paymentMethod === "CASH";
    const isCredit = paymentMethod === "CREDIT";

    // Create Order with Prisma transaction
    const newOrder = await db.$transaction(async (tx) => {
      // 1. Create order
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          customerId: customerId || null,
          customerName,
          customerPhone,
          createdById: user.id,
          orderType: orderType || "WALK_IN",
          status: "PENDING",
          paymentStatus: isPaid ? "PAID" : isCredit ? "CREDIT" : "UNPAID",
          paymentMethod: paymentMethod || "CASH",
          totalAmount,
          amountPaid: isPaid ? totalAmount : 0,
          notes: notes || null,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
          customer: true,
        },
      });

      // 2. Update Product Stock
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: {
              decrement: item.quantity,
            },
          },
        });
      }

      // 3. Update Customer Credit Balance if Credit Payment
      if (isCredit && customerId) {
        const updatedCust = await tx.customer.update({
          where: { id: customerId },
          data: {
            creditBalance: {
              increment: totalAmount,
            },
          },
        });

        await tx.creditLedger.create({
          data: {
            customerId,
            orderId: createdOrder.id,
            type: "CHARGE",
            amount: totalAmount,
            runningBalance: updatedCust.creditBalance,
            description: `Credit order #${orderNumber}`,
          },
        });
      }

      // 4. Create Payment record if Cash
      if (isPaid && customerId) {
        await tx.payment.create({
          data: {
            orderId: createdOrder.id,
            customerId,
            amount: totalAmount,
            method: "CASH",
            status: "COMPLETED",
            notes: `Cash payment at counter`,
          },
        });
      }

      return createdOrder;
    });

    // Send email confirmation asynchronously if customer email exists
    if (customer?.email) {
      sendOrderConfirmationEmail(customer.email, {
        orderNumber: newOrder.orderNumber,
        customerName: newOrder.customerName,
        totalAmount: newOrder.totalAmount,
        items: newOrder.items,
        paymentMethod: newOrder.paymentMethod,
        paymentStatus: newOrder.paymentStatus,
      }).catch(console.error);
    }

    return NextResponse.json({ success: true, order: newOrder });
  } catch (error: any) {
    console.error("Create order error:", error);
    return NextResponse.json({ error: error.message || "Failed to create order" }, { status: 500 });
  }
}
