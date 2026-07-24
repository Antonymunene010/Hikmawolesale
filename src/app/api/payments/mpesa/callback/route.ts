import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    console.log("M-PESA Callback Received:", JSON.stringify(body));

    const stkCallback = body?.Body?.stkCallback;
    if (!stkCallback) {
      return NextResponse.json({ ResultCode: 1, ResultDesc: "Invalid Callback" });
    }

    const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback;

    const payment = await db.payment.findFirst({
      where: { mpesaCheckoutId: CheckoutRequestID },
    });

    if (!payment) {
      console.warn("Payment record not found for CheckoutRequestID:", CheckoutRequestID);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    if (ResultCode === 0) {
      // Payment Successful!
      let mpesaReceiptNumber = "";
      let amountPaid = payment.amount;

      if (CallbackMetadata?.Item) {
        for (const item of CallbackMetadata.Item) {
          if (item.Name === "MpesaReceiptNumber") {
            mpesaReceiptNumber = item.Value;
          } else if (item.Name === "Amount") {
            amountPaid = Number(item.Value);
          }
        }
      }

      await db.$transaction(async (tx) => {
        // Update payment status
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: "COMPLETED",
            mpesaReceiptNumber,
            amount: amountPaid,
          },
        });

        // If payment was tied to an order
        if (payment.orderId) {
          await tx.order.update({
            where: { id: payment.orderId },
            data: {
              paymentStatus: "PAID",
              paymentMethod: "MPESA",
              amountPaid: amountPaid,
            },
          });
        }

        // If customer exists, update credit ledger if customer was clearing credit
        if (payment.customerId) {
          const customer = await tx.customer.findUnique({ where: { id: payment.customerId } });
          if (customer && customer.creditBalance > 0) {
            const newBalance = Math.max(0, customer.creditBalance - amountPaid);
            await tx.customer.update({
              where: { id: customer.id },
              data: { creditBalance: newBalance },
            });

            await tx.creditLedger.create({
              data: {
                customerId: customer.id,
                paymentId: payment.id,
                type: "PAYMENT",
                amount: amountPaid,
                runningBalance: newBalance,
                description: `M-Pesa payment (${mpesaReceiptNumber})`,
              },
            });
          }
        }
      });
    } else {
      // Payment Failed or Cancelled by User
      await db.payment.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          notes: `Failed: ${ResultDesc}`,
        },
      });
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Success" });
  } catch (error) {
    console.error("M-Pesa Callback Error:", error);
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Error Processing Callback" });
  }
}
