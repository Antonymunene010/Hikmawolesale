import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Hikma Wholesalers database...");

  const hashedPassword = await bcrypt.hash("password123", 10);

  // 1. Create Users
  const admin = await prisma.user.upsert({
    where: { email: "admin@hikma.com" },
    update: {},
    create: {
      name: "Ahmed (Owner)",
      email: "admin@hikma.com",
      phone: "0116261116",
      passwordHash: hashedPassword,
      role: Role.ADMIN,
    },
  });

  const counter = await prisma.user.upsert({
    where: { email: "counter@hikma.com" },
    update: {},
    create: {
      name: "Fatuma (Counter Staff)",
      email: "counter@hikma.com",
      phone: "0712345678",
      passwordHash: hashedPassword,
      role: Role.COUNTER,
    },
  });

  const store = await prisma.user.upsert({
    where: { email: "store@hikma.com" },
    update: {},
    create: {
      name: "Hassan (Storekeeper)",
      email: "store@hikma.com",
      phone: "0722334455",
      passwordHash: hashedPassword,
      role: Role.STORE,
    },
  });

  const delivery = await prisma.user.upsert({
    where: { email: "delivery@hikma.com" },
    update: {},
    create: {
      name: "Omar (Delivery Rider)",
      email: "delivery@hikma.com",
      phone: "0799887766",
      passwordHash: hashedPassword,
      role: Role.DELIVERY,
    },
  });

  console.log("Users created:", { admin: admin.email, counter: counter.email, store: store.email, delivery: delivery.email });

  // 2. Create Products
  const products = [
    { name: "Kabras Sugar 50kg Bag", sku: "SUG-50KG", category: "Sugar", unit: "bag", buyingPrice: 6200, sellingPrice: 6700, stockQuantity: 120, reorderLevel: 25 },
    { name: "Fresh Fri Cooking Oil 20L", sku: "OIL-20L", category: "Edible Oils", unit: "jerrican", buyingPrice: 4100, sellingPrice: 4450, stockQuantity: 80, reorderLevel: 15 },
    { name: "Pearl Basmati Rice 25kg", sku: "RIC-25KG", category: "Rice", unit: "bag", buyingPrice: 3400, sellingPrice: 3750, stockQuantity: 150, reorderLevel: 30 },
    { name: "Raha Premium Wheat Flour 12x2kg", sku: "FLR-WHT-12", category: "Flour", unit: "carton", buyingPrice: 1950, sellingPrice: 2180, stockQuantity: 90, reorderLevel: 20 },
    { name: "Soko Maize Meal 12x2kg", sku: "FLR-MZ-12", category: "Flour", unit: "carton", buyingPrice: 1700, sellingPrice: 1900, stockQuantity: 110, reorderLevel: 20 },
    { name: "Ketepa Tea Leaves 10kg Box", sku: "TEA-10KG", category: "Beverages", unit: "box", buyingPrice: 4200, sellingPrice: 4600, stockQuantity: 40, reorderLevel: 10 },
    { name: "Kensalt iodized Salt 40x500g", sku: "SLT-40X500", category: "Spices & Salt", unit: "bundle", buyingPrice: 850, sellingPrice: 980, stockQuantity: 200, reorderLevel: 40 },
    { name: "Geisha Soap 72x225g", sku: "SOP-GSH-72", category: "Personal Care", unit: "box", buyingPrice: 4800, sellingPrice: 5250, stockQuantity: 45, reorderLevel: 10 },
  ];

  for (const prod of products) {
    await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {},
      create: prod,
    });
  }
  console.log("Products seeded successfully.");

  // 3. Create Customers
  const customers = [
    { name: "Ali Retail Store (Lamu Town)", phone: "0711112222", email: "ali@lamustore.co.ke", location: "Lamu Town Main St", creditLimit: 150000, creditBalance: 32500 },
    { name: "Mwanaisha Shop (Shela)", phone: "0733334444", email: "mwanaisha@shela.co.ke", location: "Shela Waterfront", creditLimit: 80000, creditBalance: 12000 },
    { name: "Manda Island Hotel Supplies", phone: "0755556666", email: "supplies@mandahotel.com", location: "Manda Jetty", creditLimit: 250000, creditBalance: 0 },
    { name: "Mpeketoni Wholesale Kiosk", phone: "0777778888", email: null, location: "Mpeketoni Market", creditLimit: 100000, creditBalance: 45000 },
  ];

  for (const cust of customers) {
    await prisma.customer.upsert({
      where: { phone: cust.phone },
      update: {},
      create: cust,
    });
  }
  console.log("Customers seeded successfully.");

  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
