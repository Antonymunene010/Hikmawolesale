import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const order = await db.order.findUnique({
      where: { id },
      include: {
        customer: true,
        createdBy: { select: { id: true, name: true, role: true } },
        assignedDelivery: { select: { id: true, name: true, phone: true } },
        items: true,
        payments: true,
        deliveryLogs: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch order" }, { status: 500 });
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { status, assignedDeliveryId, paymentStatus, notes } = body;

    const existingOrder = await db.order.findUnique({ where: { id } });
    if (!existingOrder) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const updateData: any = {};
    if (status) updateData.status = status;
    if (assignedDeliveryId) updateData.assignedDeliveryId = assignedDeliveryId;
    if (paymentStatus) updateData.paymentStatus = paymentStatus;
    if (notes) updateData.notes = notes;

    if (status === "DELIVERED") {
      updateData.deliveredAt = new Date();
    }

    const updatedOrder = await db.order.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
        items: true,
        assignedDelivery: true,
      },
    });

    // Log delivery assignment if status changed to OUT_FOR_DELIVERY or assigned
    if (assignedDeliveryId || status === "OUT_FOR_DELIVERY" || status === "DELIVERED") {
      if (updatedOrder.assignedDeliveryId) {
        await db.deliveryLog.create({
          data: {
            orderId: id,
            deliveryPersonId: updatedOrder.assignedDeliveryId,
            status: status === "DELIVERED" ? "DELIVERED" : status === "OUT_FOR_DELIVERY" ? "IN_TRANSIT" : "ASSIGNED",
            notes: notes || null,
            deliveryLocation: updatedOrder.customer?.location || "Lamu Town",
            deliveredAt: status === "DELIVERED" ? new Date() : null,
          },
        });
      }
    }

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (error: any) {
    console.error("Update order status error:", error);
    return NextResponse.json({ error: "Failed to update order" }, { status: 500 });
  }
}
