import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const customer = await db.customer.findUnique({
      where: { id },
      include: {
        creditLedger: {
          orderBy: { createdAt: "asc" },
          include: {
            order: {
              select: {
                orderNumber: true,
                totalAmount: true,
                paymentMethod: true,
              },
            },
            payment: {
              select: {
                method: true,
                mpesaReceiptNumber: true,
              },
            },
          },
        },
      },
    });

    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        location: customer.location,
        creditLimit: customer.creditLimit,
        creditBalance: customer.creditBalance,
      },
      ledger: customer.creditLedger,
    });
  } catch (error) {
    console.error("Fetch customer statement error:", error);
    return NextResponse.json({ error: "Failed to fetch customer statement" }, { status: 500 });
  }
}
