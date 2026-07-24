import { NextResponse } from "next/server";
import { initiateStkPush } from "@/lib/mpesa";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { orderId, customerId, phoneNumber, amount, accountReference } = await req.json();

    if (!phoneNumber || !amount) {
      return NextResponse.json({ error: "Phone number and amount are required" }, { status: 400 });
    }

    const result = await initiateStkPush({
      phoneNumber,
      amount: parseFloat(amount),
      accountReference: accountReference || `HW-${orderId ? orderId.slice(0, 6) : "PAY"}`,
      transactionDesc: "Hikma Wholesalers",
    });

    if (result.success) {
      // Create pending payment record
      if (customerId || orderId) {
        await db.payment.create({
          data: {
            orderId: orderId || null,
            customerId: customerId || "unknown",
            amount: parseFloat(amount),
            method: "MPESA",
            mpesaCheckoutId: result.CheckoutRequestID,
            status: result.isMock ? "COMPLETED" : "PENDING",
            notes: `STK Push to ${phoneNumber}`,
          },
        });

        // If mock environment, immediately mark order as paid / settle credit
        if (result.isMock && orderId) {
          await db.order.update({
            where: { id: orderId },
            data: { paymentStatus: "PAID", paymentMethod: "MPESA", amountPaid: parseFloat(amount) },
          });
        }
      }

      return NextResponse.json({
        success: true,
        message: result.CustomerMessage,
        checkoutRequestId: result.CheckoutRequestID,
        isMock: result.isMock,
      });
    } else {
      return NextResponse.json({ error: result.error || "M-Pesa STK Push failed" }, { status: 400 });
    }
  } catch (error: any) {
    console.error("STK Push API error:", error);
    return NextResponse.json({ error: error.message || "Failed to trigger STK Push" }, { status: 500 });
  }
}
