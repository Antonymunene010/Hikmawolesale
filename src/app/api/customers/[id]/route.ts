import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { name, phone, email, location, creditLimit } = body;

    const existingCustomer = await db.customer.findUnique({ where: { id } });
    if (!existingCustomer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 404 });
    }

    const updateData: any = {};
    if (name) updateData.name = name;
    if (phone) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (location) updateData.location = location;

    // SAFEGUARD: Only ADMIN can change/increase creditLimit
    if (creditLimit !== undefined && parseFloat(creditLimit) !== existingCustomer.creditLimit) {
      if (user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Unauthorized: Only System Administrators can adjust approved customer credit limits." },
          { status: 403 }
        );
      }
      const newLimit = parseFloat(creditLimit);
      updateData.creditLimit = newLimit;

      await createAuditLog(
        user.id,
        user.name,
        user.role,
        "CREDIT_LIMIT_UPDATED",
        `Updated credit limit for '${existingCustomer.name}' from KES ${existingCustomer.creditLimit.toLocaleString()} to KES ${newLimit.toLocaleString()}`
      );
    }

    const updatedCustomer = await db.customer.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ success: true, customer: updatedCustomer });
  } catch (error: any) {
    console.error("Update customer error:", error);
    return NextResponse.json({ error: error.message || "Failed to update customer" }, { status: 500 });
  }
}
