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
    const createdById = searchParams.get("createdById");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    const where: any = {};
    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (customerId) where.customerId = customerId;
    if (orderType) where.orderType = orderType;
    if (createdById) where.createdById = createdById;

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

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
      orderType,
      paymentMethod, // CASH, MPESA, CREDIT, SPLIT
      upfrontAmount: rawUpfront,
      upfrontMethod,
      cashAmount: rawCashAmount, // For SPLIT: how much cash the customer pays
      items,
      notes,
    } = await req.json();

    if (!customerName || !customerPhone || !items || !items.length) {
      return NextResponse.json({ error: "Customer info and order items are required" }, { status: 400 });
    }

    // 1. Verify staff user exists
    let dbUser = await db.user.findUnique({ where: { id: user.id } });
    if (!dbUser) {
      dbUser = await db.user.findFirst({ where: { isActive: true } });
    }
    if (!dbUser) {
      return NextResponse.json({ error: "No active staff account found to process order" }, { status: 400 });
    }

    // 2. Verify customer if customerId passed
    let validCustomerId: string | null = null;
    let customer = null;
    if (customerId && typeof customerId === "string" && customerId.trim() !== "") {
      customer = await db.customer.findUnique({ where: { id: customerId } });
      if (customer) {
        validCustomerId = customer.id;
      }
    }

    // 3. Validate products & stock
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

    // 4. Calculate payment amounts based on method
    const isCash = paymentMethod === "CASH";
    const isMpesa = paymentMethod === "MPESA";
    const isCredit = paymentMethod === "CREDIT";
    const isSplit = paymentMethod === "SPLIT";

    let amountPaid = 0;
    let creditAmount = 0;

    if (isCash) {
      amountPaid = totalAmount;
    } else if (isMpesa) {
      amountPaid = totalAmount;
    } else if (isCredit) {
      const upfrontAmount = rawUpfront ? Math.min(totalAmount, Math.max(0, parseFloat(rawUpfront))) : 0;
      amountPaid = upfrontAmount;
      creditAmount = totalAmount - upfrontAmount;
    } else if (isSplit) {
      const cashAmount = rawCashAmount ? Math.min(totalAmount, Math.max(0, parseFloat(rawCashAmount))) : 0;
      if (cashAmount <= 0) {
        return NextResponse.json({ error: "Cash amount is required for split payment" }, { status: 400 });
      }
      amountPaid = cashAmount;
      creditAmount = totalAmount - cashAmount;
    }

    // Validate credit limit for CREDIT and SPLIT methods
    if ((isCredit || isSplit) && creditAmount > 0) {
      if (!customer) {
        return NextResponse.json({ error: "Registered customer account required for credit orders" }, { status: 400 });
      }
      const availableCredit = customer.creditLimit - customer.creditBalance;
      if (creditAmount > availableCredit) {
        return NextResponse.json(
          { error: `Credit amount (KES ${creditAmount.toLocaleString()}) exceeds available credit (KES ${availableCredit.toLocaleString()}).` },
          { status: 400 }
        );
      }
    }

    const orderNumber = generateOrderNumber();

    // Determine payment status
    let paymentStatus: "UNPAID" | "PARTIAL" | "PAID" | "CREDIT" = "UNPAID";
    if (isCash || isMpesa) {
      paymentStatus = "PAID";
    } else if (isCredit) {
      if (amountPaid >= totalAmount) {
        paymentStatus = "PAID";
      } else if (amountPaid > 0) {
        paymentStatus = "PARTIAL";
      } else {
        paymentStatus = "CREDIT";
      }
    } else if (isSplit) {
      paymentStatus = "PARTIAL";
    }

    // Execute order creation in database transaction
    const newOrder = await db.$transaction(async (tx) => {
      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          customerId: validCustomerId,
          customerName,
          customerPhone,
          createdById: dbUser.id,
          orderType: orderType || "WALK_IN",
          status: "PENDING",
          paymentStatus,
          paymentMethod: paymentMethod || "CASH",
          totalAmount,
          amountPaid,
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

      // Decrement product stock
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: item.quantity } },
        });
      }

      // Update credit balance for CREDIT or SPLIT methods
      if ((isCredit || isSplit) && validCustomerId && creditAmount > 0) {
        const updatedCust = await tx.customer.update({
          where: { id: validCustomerId },
          data: { creditBalance: { increment: creditAmount } },
        });

        const description = isSplit
          ? `Split order #${orderNumber} (Total: KES ${totalAmount.toLocaleString()}, Cash: KES ${amountPaid.toLocaleString()}, Credit: KES ${creditAmount.toLocaleString()})`
          : amountPaid > 0
          ? `Credit order #${orderNumber} (Total: KES ${totalAmount.toLocaleString()}, Deposit: KES ${amountPaid.toLocaleString()})`
          : `Credit order #${orderNumber}`;

        await tx.creditLedger.create({
          data: {
            customerId: validCustomerId,
            orderId: createdOrder.id,
            type: "CHARGE",
            amount: creditAmount,
            runningBalance: updatedCust.creditBalance,
            description,
          },
        });
      }

      // Log payment record for cash portion
      if (amountPaid > 0 && validCustomerId) {
        const payMethod = isSplit ? "CASH" : isCash ? "CASH" : isCredit ? (upfrontMethod || "CASH") : "MPESA";
        const payNotes = isSplit
          ? `Cash portion of split payment`
          : isCash
          ? "Full cash payment"
          : isCredit && amountPaid < totalAmount
          ? `Upfront deposit (${upfrontMethod || "CASH"})`
          : "Full payment";

        await tx.payment.create({
          data: {
            orderId: createdOrder.id,
            customerId: validCustomerId,
            amount: amountPaid,
            method: payMethod as any,
            status: "COMPLETED",
            notes: payNotes,
          },
        });
      }

      return createdOrder;
    });

    // Async email confirmation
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
