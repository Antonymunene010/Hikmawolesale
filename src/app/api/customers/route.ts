import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";

    const where: any = { isActive: true };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const customers = await db.customer.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    return NextResponse.json({ customers });
  } catch (error) {
    console.error("Fetch customers error:", error);
    return NextResponse.json({ error: "Failed to fetch customers" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, phone, email, location, creditLimit } = await req.json();

    if (!name || !phone || !location) {
      return NextResponse.json({ error: "Name, phone, and location are required" }, { status: 400 });
    }

    const customer = await db.customer.create({
      data: {
        name,
        phone,
        email: email || null,
        location,
        creditLimit: parseFloat(creditLimit || 0),
        creditBalance: 0,
      },
    });

    return NextResponse.json({ success: true, customer });
  } catch (error: any) {
    console.error("Create customer error:", error);
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Customer phone number already exists" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to create customer" }, { status: 500 });
  }
}
