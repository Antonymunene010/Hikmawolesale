import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: orderId } = await params;
    const { items, reason } = await req.json();

    if (!items || !items.length) {
      return NextResponse.json({ error: "At least one item is required for a return" }, { status: 400 });
    }

    if (!reason || !reason.trim()) {
      return NextResponse.json({ error: "Return reason is required" }, { status: 400 });
    }

    // Verify order exists
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { items: true, customer: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Verify staff user exists in DB
    let dbUser = await db.user.findUnique({ where: { id: user.id } });
    if (!dbUser) {
      dbUser = await db.user.findFirst({ where: { isActive: true } });
    }
    if (!dbUser) {
      return NextResponse.json({ error: "No active staff account found" }, { status: 400 });
    }

    // Validate return items against order items
    let totalRefund = 0;
    const returnItemsData: Array<{
      orderItemId: string;
      productId: string;
      productName: string;
      quantity: number;
      unitPrice: number;
      refundAmount: number;
    }> = [];

    for (const item of items) {
      const orderItem = order.items.find((oi) => oi.id === item.orderItemId);
      if (!orderItem) {
        return NextResponse.json({ error: `Order item not found: ${item.orderItemId}` }, { status: 400 });
      }

      if (item.returnQuantity <= 0 || item.returnQuantity > orderItem.quantity) {
        return NextResponse.json(
          { error: `Invalid return quantity for ${orderItem.productName}. Max: ${orderItem.quantity}` },
          { status: 400 }
        );
      }

      const refundAmount = orderItem.unitPrice * item.returnQuantity;
      totalRefund += refundAmount;

      returnItemsData.push({
        orderItemId: orderItem.id,
        productId: orderItem.productId,
        productName: orderItem.productName,
        quantity: item.returnQuantity,
        unitPrice: orderItem.unitPrice,
        refundAmount,
      });
    }

    // Execute return in a transaction
    const newReturn = await db.$transaction(async (tx) => {
      // Create Return record
      const createdReturn = await tx.return.create({
        data: {
          orderId: order.id,
          processedById: dbUser.id,
          reason: reason.trim(),
          totalRefund,
          status: "COMPLETED",
          items: {
            create: returnItemsData,
          },
        },
        include: { items: true },
      });

      // Restore stock for each returned item
      for (const item of returnItemsData) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { increment: item.quantity } },
        });
      }

      // If the order was on credit or split, reduce the customer's credit balance
      const isCredit = order.paymentMethod === "CREDIT" || order.paymentMethod === "SPLIT";
      if (isCredit && order.customerId) {
        const creditRefund = Math.min(totalRefund, order.totalAmount - order.amountPaid);

        if (creditRefund > 0) {
          const updatedCust = await tx.customer.update({
            where: { id: order.customerId },
            data: { creditBalance: { decrement: creditRefund } },
          });

          await tx.creditLedger.create({
            data: {
              customerId: order.customerId,
              orderId: order.id,
              type: "REFUND",
              amount: creditRefund,
              runningBalance: updatedCust.creditBalance,
              description: `Return on order #${order.orderNumber} — ${returnItemsData.map((i) => `${i.quantity}x ${i.productName}`).join(", ")}`,
            },
          });
        }
      }

      // Update order amounts
      const newTotal = order.totalAmount - totalRefund;
      const newAmountPaid = Math.min(order.amountPaid, newTotal);

      await tx.order.update({
        where: { id: order.id },
        data: {
          totalAmount: newTotal,
          amountPaid: newAmountPaid,
          paymentStatus: newTotal <= 0 ? "PAID" : newAmountPaid >= newTotal ? "PAID" : newAmountPaid > 0 ? "PARTIAL" : "CREDIT",
        },
      });

      return createdReturn;
    });

    // Write to audit log
    await createAuditLog(
      dbUser.id,
      dbUser.name,
      dbUser.role,
      "RETURN_PROCESSED",
      `Processed return on Order #${order.orderNumber} for KES ${totalRefund.toLocaleString()} refund. Reason: '${reason.trim()}'`
    );

    return NextResponse.json({
      success: true,
      return: newReturn,
      message: `Return processed. ${returnItemsData.length} item(s) refunded. KES ${totalRefund.toLocaleString()} total.`,
    });
  } catch (error: any) {
    console.error("Process return error:", error);
    return NextResponse.json({ error: error.message || "Failed to process return" }, { status: 500 });
  }
}
