import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const body = await req.json();

    const {
      name,
      sku,
      category,
      unit,
      buyingPrice,
      sellingPrice,
      stockQuantity,
      reorderLevel,
      isActive,
      stockAdjustment, // e.g. +10 or -5
    } = body;

    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (sku !== undefined) updateData.sku = sku;
    if (category !== undefined) updateData.category = category;
    if (unit !== undefined) updateData.unit = unit;
    if (buyingPrice !== undefined) updateData.buyingPrice = parseFloat(buyingPrice);
    if (sellingPrice !== undefined) updateData.sellingPrice = parseFloat(sellingPrice);
    if (reorderLevel !== undefined) updateData.reorderLevel = parseInt(reorderLevel);
    if (isActive !== undefined) updateData.isActive = isActive;

    if (stockQuantity !== undefined) {
      updateData.stockQuantity = parseInt(stockQuantity);
    } else if (stockAdjustment !== undefined) {
      updateData.stockQuantity = Math.max(0, existing.stockQuantity + parseInt(stockAdjustment));
    }

    const updatedProduct = await db.product.update({
      where: { id },
      data: updateData,
    });

    // Write audit log
    const auditDetail = stockAdjustment !== undefined
      ? `Adjusted stock for '${existing.name}' (${existing.sku}) by ${stockAdjustment > 0 ? "+" : ""}${stockAdjustment} units. New stock: ${updatedProduct.stockQuantity}`
      : `Updated product details for '${updatedProduct.name}' (${updatedProduct.sku})`;

    await createAuditLog(
      user.id,
      user.name,
      user.role,
      stockAdjustment !== undefined ? "STOCK_ADJUSTED" : "PRODUCT_UPDATED",
      auditDetail
    );

    return NextResponse.json({ success: true, product: updatedProduct });
  } catch (error: any) {
    console.error("Update product error:", error);
    return NextResponse.json({ error: error.message || "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { id } = await params;
    const prod = await db.product.update({
      where: { id },
      data: { isActive: false },
    });

    await createAuditLog(
      user.id,
      user.name,
      user.role,
      "PRODUCT_DEACTIVATED",
      `Deactivated product '${prod.name}' (${prod.sku})`
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
