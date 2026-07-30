import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized. Admin access required." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    const where: any = {};
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) {
        const end = new Date(dateTo);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const users = await db.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
      },
    });

    const orders = await db.order.findMany({
      where,
      select: {
        id: true,
        orderNumber: true,
        createdById: true,
        totalAmount: true,
        amountPaid: true,
        paymentMethod: true,
        createdAt: true,
      },
    });

    const staffPerformance = users
      .map((staff) => {
        const staffOrders = orders.filter((o) => o.createdById === staff.id);
        const totalSales = staffOrders.reduce((sum, o) => sum + o.totalAmount, 0);

        const cashSales = staffOrders
          .filter((o) => o.paymentMethod === "CASH")
          .reduce((sum, o) => sum + o.totalAmount, 0);

        const mpesaSales = staffOrders
          .filter((o) => o.paymentMethod === "MPESA")
          .reduce((sum, o) => sum + o.totalAmount, 0);

        const splitCash = staffOrders
          .filter((o) => o.paymentMethod === "SPLIT")
          .reduce((sum, o) => sum + o.amountPaid, 0);

        const creditIssued = staffOrders
          .filter((o) => o.paymentMethod === "CREDIT" || o.paymentMethod === "SPLIT")
          .reduce((sum, o) => sum + Math.max(0, o.totalAmount - o.amountPaid), 0);

        const lastOrder = staffOrders.length > 0 ? staffOrders[staffOrders.length - 1].createdAt : null;

        return {
          staffId: staff.id,
          staffName: staff.name,
          staffEmail: staff.email,
          staffRole: staff.role,
          ordersCount: staffOrders.length,
          totalSales,
          totalCashCollected: cashSales + splitCash,
          totalMpesaCollected: mpesaSales,
          totalCreditIssued: creditIssued,
          lastOrderAt: lastOrder,
        };
      })
      .filter((staff) => {
        // Exclude storekeepers and riders who don't have counter sales counter
        if (staff.staffRole === "STOREKEEPER" || staff.staffRole === "RIDER" || staff.staffRole === "DRIVER") {
          return staff.ordersCount > 0;
        }
        return true;
      });

    return NextResponse.json({ staffPerformance });
  } catch (error) {
    console.error("Fetch staff performance error:", error);
    return NextResponse.json({ error: "Failed to fetch staff performance" }, { status: 500 });
  }
}
