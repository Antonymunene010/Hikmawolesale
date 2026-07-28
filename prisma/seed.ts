import { PrismaClient, Role, OrderStatus, PaymentStatus, PaymentMethod, OrderType, LedgerType, DeliveryStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Hikma Wholesalers PostgreSQL database with realistic multi-transaction data...");

  const hashedPassword = await bcrypt.hash("password123", 10);

  // 1. Create Staff Users
  const admin = await prisma.user.upsert({
    where: { email: "admin@hikma.com" },
    update: { passwordHash: hashedPassword, isActive: true },
    create: {
      name: "Ahmed (Owner)",
      email: "admin@hikma.com",
      phone: "0116261116",
      passwordHash: hashedPassword,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  const counter1 = await prisma.user.upsert({
    where: { email: "counter@hikma.com" },
    update: { passwordHash: hashedPassword, isActive: true },
    create: {
      name: "Fatuma (Morning Counter)",
      email: "counter@hikma.com",
      phone: "0712345678",
      passwordHash: hashedPassword,
      role: Role.COUNTER,
      isActive: true,
    },
  });

  const counter2 = await prisma.user.upsert({
    where: { email: "amina@hikma.com" },
    update: { passwordHash: hashedPassword, isActive: true },
    create: {
      name: "Amina (Evening Shift Counter)",
      email: "amina@hikma.com",
      phone: "0788112233",
      passwordHash: hashedPassword,
      role: Role.COUNTER,
      isActive: true,
    },
  });

  const store = await prisma.user.upsert({
    where: { email: "store@hikma.com" },
    update: { passwordHash: hashedPassword, isActive: true },
    create: {
      name: "Hassan (Storekeeper)",
      email: "store@hikma.com",
      phone: "0722334455",
      passwordHash: hashedPassword,
      role: Role.STORE,
      isActive: true,
    },
  });

  const delivery1 = await prisma.user.upsert({
    where: { email: "delivery@hikma.com" },
    update: { passwordHash: hashedPassword, isActive: true },
    create: {
      name: "Omar (Delivery Rider)",
      email: "delivery@hikma.com",
      phone: "0799887766",
      passwordHash: hashedPassword,
      role: Role.DELIVERY,
      isActive: true,
    },
  });

  const delivery2 = await prisma.user.upsert({
    where: { email: "said@hikma.com" },
    update: { passwordHash: hashedPassword, isActive: true },
    create: {
      name: "Said (Boat Delivery Captain)",
      email: "said@hikma.com",
      phone: "0744556677",
      passwordHash: hashedPassword,
      role: Role.DELIVERY,
      isActive: true,
    },
  });

  console.log("Staff accounts verified.");

  // 2. Create Product Catalog
  const productsData = [
    { name: "Kabras Sugar 50kg Bag", sku: "SUG-50KG", category: "Sugar", unit: "bag", buyingPrice: 6200, sellingPrice: 6700, stockQuantity: 140, reorderLevel: 25 },
    { name: "Fresh Fri Cooking Oil 20L", sku: "OIL-20L", category: "Edible Oils", unit: "jerrican", buyingPrice: 4100, sellingPrice: 4450, stockQuantity: 85, reorderLevel: 15 },
    { name: "Pearl Basmati Rice 25kg", sku: "RIC-25KG", category: "Rice", unit: "bag", buyingPrice: 3400, sellingPrice: 3750, stockQuantity: 160, reorderLevel: 30 },
    { name: "Raha Premium Wheat Flour 12x2kg", sku: "FLR-WHT-12", category: "Flour", unit: "carton", buyingPrice: 1950, sellingPrice: 2180, stockQuantity: 95, reorderLevel: 20 },
    { name: "Soko Maize Meal 12x2kg", sku: "FLR-MZ-12", category: "Flour", unit: "carton", buyingPrice: 1700, sellingPrice: 1900, stockQuantity: 115, reorderLevel: 20 },
    { name: "Ketepa Tea Leaves 10kg Box", sku: "TEA-10KG", category: "Beverages", unit: "box", buyingPrice: 4200, sellingPrice: 4600, stockQuantity: 42, reorderLevel: 10 },
    { name: "Kensalt Iodized Salt 40x500g", sku: "SLT-40X500", category: "Spices & Salt", unit: "bundle", buyingPrice: 850, sellingPrice: 980, stockQuantity: 210, reorderLevel: 40 },
    { name: "Geisha Soap 72x225g", sku: "SOP-GSH-72", category: "Personal Care", unit: "box", buyingPrice: 4800, sellingPrice: 5250, stockQuantity: 8, reorderLevel: 15 },
    { name: "Brookside Long Life Milk 12x1L", sku: "MLK-12X1L", category: "Dairy", unit: "carton", buyingPrice: 1650, sellingPrice: 1850, stockQuantity: 6, reorderLevel: 12 },
    { name: "Minute Maid Mango Juice 12x1L", sku: "JUC-12X1L", category: "Beverages", unit: "carton", buyingPrice: 1800, sellingPrice: 2050, stockQuantity: 68, reorderLevel: 15 },
    { name: "Yellow Beans 50kg Bag", sku: "BNS-50KG", category: "Pulses & Grains", unit: "bag", buyingPrice: 7500, sellingPrice: 8200, stockQuantity: 48, reorderLevel: 10 },
    { name: "Blue Band Butter 24x500g", sku: "BTR-24X500", category: "Dairy", unit: "carton", buyingPrice: 3600, sellingPrice: 4050, stockQuantity: 32, reorderLevel: 8 },
  ];

  const dbProducts: any[] = [];
  for (const prod of productsData) {
    const p = await prisma.product.upsert({
      where: { sku: prod.sku },
      update: {
        name: prod.name,
        buyingPrice: prod.buyingPrice,
        sellingPrice: prod.sellingPrice,
        stockQuantity: prod.stockQuantity,
        reorderLevel: prod.reorderLevel,
      },
      create: prod,
    });
    dbProducts.push(p);
  }
  console.log(`Seeded ${dbProducts.length} products.`);

  // 3. Create Wholesale Customers
  const customersData = [
    { name: "Ali Retail Store (Lamu Town)", phone: "0711112222", email: "ali@lamustore.co.ke", location: "Lamu Town Main St", creditLimit: 150000, creditBalance: 32500, createdById: admin.id },
    { name: "Mwanaisha Shop (Shela)", phone: "0733334444", email: "mwanaisha@shela.co.ke", location: "Shela Waterfront", creditLimit: 80000, creditBalance: 12000, createdById: counter1.id },
    { name: "Manda Island Hotel Supplies", phone: "0755556666", email: "supplies@mandahotel.com", location: "Manda Jetty", creditLimit: 250000, creditBalance: 0, createdById: admin.id },
    { name: "Mpeketoni Wholesale Kiosk", phone: "0777778888", email: "info@mpeketoni.co.ke", location: "Mpeketoni Market", creditLimit: 100000, creditBalance: 45000, createdById: counter1.id },
    { name: "Shela Mini Mart", phone: "0722114455", email: null, location: "Shela Waterfront", creditLimit: 60000, creditBalance: 8500, createdById: counter2.id },
    { name: "Amu Supermarket", phone: "0766443322", email: "orders@amusuper.co.ke", location: "Lamu Waterfront", creditLimit: 300000, creditBalance: 75000, createdById: admin.id },
    { name: "Matondoni Traders", phone: "0799001122", email: null, location: "Matondoni Village", creditLimit: 50000, creditBalance: 15000, createdById: counter2.id },
    { name: "Kizingitoni Grocers", phone: "0788776655", email: null, location: "Kizingitoni Island", creditLimit: 70000, creditBalance: 0, createdById: counter1.id },
  ];

  const dbCustomers: any[] = [];
  for (const cust of customersData) {
    const c = await prisma.customer.upsert({
      where: { phone: cust.phone },
      update: {
        name: cust.name,
        location: cust.location,
        creditLimit: cust.creditLimit,
        creditBalance: cust.creditBalance,
      },
      create: cust,
    });
    dbCustomers.push(c);
  }

  // 4. Create Varied Wholesale Orders & Transactions
  const ordersList = [
    {
      orderNumber: "HW-20260725-1001",
      customerId: dbCustomers[0].id,
      customerName: dbCustomers[0].name,
      customerPhone: dbCustomers[0].phone,
      createdById: counter1.id,
      assignedDeliveryId: delivery1.id,
      status: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PARTIAL,
      paymentMethod: PaymentMethod.SPLIT,
      orderType: OrderType.WALK_IN,
      totalAmount: 42220,
      amountPaid: 10000,
      notes: "Cash + Credit split order. Delivered to Lamu Town Main St.",
      items: [
        { productId: dbProducts[0].id, productName: dbProducts[0].name, unit: dbProducts[0].unit, quantity: 5, unitPrice: dbProducts[0].sellingPrice, totalPrice: 33500 },
        { productId: dbProducts[3].id, productName: dbProducts[3].name, unit: dbProducts[3].unit, quantity: 4, unitPrice: dbProducts[3].sellingPrice, totalPrice: 8720 },
      ],
    },
    {
      orderNumber: "HW-20260725-1002",
      customerId: dbCustomers[2].id,
      customerName: dbCustomers[2].name,
      customerPhone: dbCustomers[2].phone,
      createdById: counter1.id,
      assignedDeliveryId: delivery2.id,
      status: OrderStatus.OUT_FOR_DELIVERY,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.MPESA,
      orderType: OrderType.PHONE,
      totalAmount: 22250,
      amountPaid: 22250,
      notes: "Paid via M-Pesa STK Push. Boat delivery to Manda Jetty.",
      items: [
        { productId: dbProducts[1].id, productName: dbProducts[1].name, unit: dbProducts[1].unit, quantity: 5, unitPrice: dbProducts[1].sellingPrice, totalPrice: 22250 },
      ],
    },
    {
      orderNumber: "HW-20260725-1003",
      customerId: dbCustomers[1].id,
      customerName: dbCustomers[1].name,
      customerPhone: dbCustomers[1].phone,
      createdById: counter2.id,
      assignedDeliveryId: delivery1.id,
      status: OrderStatus.PACKED,
      paymentStatus: PaymentStatus.CREDIT,
      paymentMethod: PaymentMethod.CREDIT,
      orderType: OrderType.WALK_IN,
      totalAmount: 12230,
      amountPaid: 0,
      notes: "Charged to approved credit ledger.",
      items: [
        { productId: dbProducts[2].id, productName: dbProducts[2].name, unit: dbProducts[2].unit, quantity: 3, unitPrice: dbProducts[2].sellingPrice, totalPrice: 11250 },
        { productId: dbProducts[6].id, productName: dbProducts[6].name, unit: dbProducts[6].unit, quantity: 1, unitPrice: dbProducts[6].sellingPrice, totalPrice: 980 },
      ],
    },
    {
      orderNumber: "HW-20260725-1004",
      customerId: null,
      customerName: "Shariff (Walk-in Buyer)",
      customerPhone: "0712998877",
      createdById: counter2.id,
      assignedDeliveryId: null,
      status: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.CASH,
      orderType: OrderType.WALK_IN,
      totalAmount: 18000,
      amountPaid: 18000,
      notes: "Full cash payment at counter.",
      items: [
        { productId: dbProducts[0].id, productName: dbProducts[0].name, unit: dbProducts[0].unit, quantity: 2, unitPrice: dbProducts[0].sellingPrice, totalPrice: 13400 },
        { productId: dbProducts[5].id, productName: dbProducts[5].name, unit: dbProducts[5].unit, quantity: 1, unitPrice: dbProducts[5].sellingPrice, totalPrice: 4600 },
      ],
    },
    {
      orderNumber: "HW-20260725-1005",
      customerId: dbCustomers[5].id,
      customerName: dbCustomers[5].name,
      customerPhone: dbCustomers[5].phone,
      createdById: admin.id,
      assignedDeliveryId: delivery1.id,
      status: OrderStatus.PROCESSING,
      paymentStatus: PaymentStatus.PARTIAL,
      paymentMethod: PaymentMethod.CREDIT,
      orderType: OrderType.PHONE,
      totalAmount: 75200,
      amountPaid: 25000,
      notes: "Bulk order. KES 25,000 cash deposit received, KES 50,200 on credit.",
      items: [
        { productId: dbProducts[0].id, productName: dbProducts[0].name, unit: dbProducts[0].unit, quantity: 10, unitPrice: dbProducts[0].sellingPrice, totalPrice: 67000 },
        { productId: dbProducts[10].id, productName: dbProducts[10].name, unit: dbProducts[10].unit, quantity: 1, unitPrice: dbProducts[10].sellingPrice, totalPrice: 8200 },
      ],
    },
    {
      orderNumber: "HW-20260725-1006",
      customerId: dbCustomers[3].id,
      customerName: dbCustomers[3].name,
      customerPhone: dbCustomers[3].phone,
      createdById: counter1.id,
      assignedDeliveryId: delivery2.id,
      status: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.MPESA,
      orderType: OrderType.PHONE,
      totalAmount: 31000,
      amountPaid: 31000,
      notes: "Mpeketoni shipment via M-Pesa STK.",
      items: [
        { productId: dbProducts[1].id, productName: dbProducts[1].name, unit: dbProducts[1].unit, quantity: 4, unitPrice: dbProducts[1].sellingPrice, totalPrice: 17800 },
        { productId: dbProducts[2].id, productName: dbProducts[2].name, unit: dbProducts[2].unit, quantity: 3, unitPrice: dbProducts[2].sellingPrice, totalPrice: 11250 },
        { productId: dbProducts[9].id, productName: dbProducts[9].name, unit: dbProducts[9].unit, quantity: 1, unitPrice: dbProducts[9].sellingPrice, totalPrice: 2050 },
      ],
    },
    {
      orderNumber: "HW-20260725-1007",
      customerId: dbCustomers[4].id,
      customerName: dbCustomers[4].name,
      customerPhone: dbCustomers[4].phone,
      createdById: counter2.id,
      assignedDeliveryId: delivery1.id,
      status: OrderStatus.DELIVERED,
      paymentStatus: PaymentStatus.PAID,
      paymentMethod: PaymentMethod.MPESA,
      orderType: OrderType.WALK_IN,
      totalAmount: 30650,
      amountPaid: 30650,
      notes: "Shela Mini Mart weekly dairy and butter restock.",
      items: [
        { productId: dbProducts[8].id, productName: dbProducts[8].name, unit: dbProducts[8].unit, quantity: 10, unitPrice: dbProducts[8].sellingPrice, totalPrice: 18500 },
        { productId: dbProducts[11].id, productName: dbProducts[11].name, unit: dbProducts[11].unit, quantity: 3, unitPrice: dbProducts[11].sellingPrice, totalPrice: 12150 },
      ],
    },
    {
      orderNumber: "HW-20260725-1008",
      customerId: dbCustomers[6].id,
      customerName: dbCustomers[6].name,
      customerPhone: dbCustomers[6].phone,
      createdById: counter2.id,
      assignedDeliveryId: delivery2.id,
      status: OrderStatus.PACKED,
      paymentStatus: PaymentStatus.PARTIAL,
      paymentMethod: PaymentMethod.SPLIT,
      orderType: OrderType.PHONE,
      totalAmount: 48500,
      amountPaid: 20000,
      notes: "Matondoni Traders order. KES 20,000 M-Pesa deposit, balance KES 28,500 on credit.",
      items: [
        { productId: dbProducts[0].id, productName: dbProducts[0].name, unit: dbProducts[0].unit, quantity: 5, unitPrice: dbProducts[0].sellingPrice, totalPrice: 33500 },
        { productId: dbProducts[2].id, productName: dbProducts[2].name, unit: dbProducts[2].unit, quantity: 4, unitPrice: dbProducts[2].sellingPrice, totalPrice: 15000 },
      ],
    },
  ];

  for (const oData of ordersList) {
    const { items, ...orderInfo } = oData;

    const existingOrder = await prisma.order.findUnique({ where: { orderNumber: orderInfo.orderNumber } });
    if (!existingOrder) {
      const createdOrder = await prisma.order.create({
        data: {
          ...orderInfo,
          items: {
            create: items,
          },
        },
      });

      // Add payment record if paid
      if (orderInfo.amountPaid > 0) {
        await prisma.payment.create({
          data: {
            orderId: createdOrder.id,
            customerId: orderInfo.customerId || dbCustomers[0].id,
            createdById: orderInfo.createdById,
            amount: orderInfo.amountPaid,
            method: orderInfo.paymentMethod === PaymentMethod.SPLIT ? PaymentMethod.MPESA : orderInfo.paymentMethod,
            mpesaReceiptNumber: orderInfo.paymentMethod === PaymentMethod.MPESA || orderInfo.paymentMethod === PaymentMethod.SPLIT ? `QK77${Math.floor(100000 + Math.random() * 900000)}` : null,
            status: "COMPLETED",
            notes: `Payment for Order #${createdOrder.orderNumber}`,
          },
        });
      }

      // Add delivery log if assigned
      if (orderInfo.assignedDeliveryId) {
        await prisma.deliveryLog.create({
          data: {
            orderId: createdOrder.id,
            deliveryPersonId: orderInfo.assignedDeliveryId,
            status: orderInfo.status === OrderStatus.DELIVERED ? DeliveryStatus.DELIVERED : orderInfo.status === OrderStatus.OUT_FOR_DELIVERY ? DeliveryStatus.IN_TRANSIT : DeliveryStatus.ASSIGNED,
            deliveryLocation: dbCustomers.find((c) => c.id === orderInfo.customerId)?.location || "Lamu Waterfront",
            notes: orderInfo.notes,
            deliveredAt: orderInfo.status === OrderStatus.DELIVERED ? new Date() : null,
          },
        });
      }

      // Add credit ledger entry if credit or split
      if (orderInfo.customerId && (orderInfo.paymentMethod === PaymentMethod.CREDIT || orderInfo.paymentMethod === PaymentMethod.SPLIT)) {
        const creditAmt = Math.max(0, orderInfo.totalAmount - orderInfo.amountPaid);
        if (creditAmt > 0) {
          await prisma.creditLedger.create({
            data: {
              customerId: orderInfo.customerId,
              orderId: createdOrder.id,
              type: LedgerType.CHARGE,
              amount: creditAmt,
              runningBalance: 32500,
              description: `Order #${createdOrder.orderNumber} (Total: KES ${createdOrder.totalAmount.toLocaleString()})`,
            },
          });
        }
      }
    }
  }

  // 5. Seed Sales Returns & Refunds
  const createdOrdersMap = await prisma.order.findMany({
    include: { items: true },
  });

  const order1001 = createdOrdersMap.find((o) => o.orderNumber === "HW-20260725-1001");
  if (order1001) {
    const wheatFlourItem = order1001.items.find((i) => i.productName.includes("Raha Premium Wheat"));
    if (wheatFlourItem) {
      const existingReturn = await prisma.return.findFirst({ where: { orderId: order1001.id } });
      if (!existingReturn) {
        const refundAmt = wheatFlourItem.unitPrice * 2; // KES 4,360
        const ret1 = await prisma.return.create({
          data: {
            orderId: order1001.id,
            processedById: counter2.id,
            reason: "2 cartons damaged by salt water splash during boat transit to Shela",
            totalRefund: refundAmt,
            status: "COMPLETED",
            items: {
              create: [
                {
                  orderItemId: wheatFlourItem.id,
                  productId: wheatFlourItem.productId,
                  productName: wheatFlourItem.productName,
                  quantity: 2,
                  unitPrice: wheatFlourItem.unitPrice,
                  refundAmount: refundAmt,
                },
              ],
            },
          },
        });

        if (order1001.customerId) {
          await prisma.creditLedger.create({
            data: {
              customerId: order1001.customerId,
              orderId: order1001.id,
              type: LedgerType.REFUND,
              amount: ret1.totalRefund,
              runningBalance: 28140,
              description: `Sales Refund credit adjustment for damaged items on Order #${order1001.orderNumber}`,
            },
          });
        }
      }
    }
  }

  const order1004 = createdOrdersMap.find((o) => o.orderNumber === "HW-20260725-1004");
  if (order1004) {
    const teaItem = order1004.items.find((i) => i.productName.includes("Ketepa Tea"));
    if (teaItem) {
      const existingReturn = await prisma.return.findFirst({ where: { orderId: order1004.id } });
      if (!existingReturn) {
        const refundAmt = teaItem.unitPrice * 1; // KES 4,600
        await prisma.return.create({
          data: {
            orderId: order1004.id,
            processedById: counter1.id,
            reason: "Walk-in customer returned unopened Ketepa Tea 10kg Box for cash refund",
            totalRefund: refundAmt,
            status: "COMPLETED",
            items: {
              create: [
                {
                  orderItemId: teaItem.id,
                  productId: teaItem.productId,
                  productName: teaItem.productName,
                  quantity: 1,
                  unitPrice: teaItem.unitPrice,
                  refundAmount: refundAmt,
                },
              ],
            },
          },
        });
      }
    }
  }

  const order1006 = createdOrdersMap.find((o) => o.orderNumber === "HW-20260725-1006");
  if (order1006) {
    const oilItem = order1006.items.find((i) => i.productName.includes("Fresh Fri Cooking Oil"));
    if (oilItem) {
      const existingReturn = await prisma.return.findFirst({ where: { orderId: order1006.id } });
      if (!existingReturn) {
        const refundAmt = oilItem.unitPrice * 1; // KES 4,450
        await prisma.return.create({
          data: {
            orderId: order1006.id,
            processedById: admin.id,
            reason: "1 Jerrican leaking seal reported on delivery to Mpeketoni",
            totalRefund: refundAmt,
            status: "COMPLETED",
            items: {
              create: [
                {
                  orderItemId: oilItem.id,
                  productId: oilItem.productId,
                  productName: oilItem.productName,
                  quantity: 1,
                  unitPrice: oilItem.unitPrice,
                  refundAmount: refundAmt,
                },
              ],
            },
          },
        });
      }
    }
  }

  // 6. Audit Logs
  const auditLogsData = [
    { userId: admin.id, userName: admin.name, userRole: admin.role, action: "CUSTOMER_REGISTERED", details: "Registered customer 'Amu Supermarket' (0766443322) with initial credit limit KES 300,000" },
    { userId: admin.id, userName: admin.name, userRole: admin.role, action: "CREDIT_LIMIT_UPDATED", details: "Updated credit limit for 'Ali Retail Store' from KES 100,000 to KES 150,000" },
    { userId: counter1.id, userName: counter1.name, userRole: counter1.role, action: "CUSTOMER_REGISTERED", details: "Registered customer 'Mpeketoni Wholesale Kiosk' (0777778888) with initial credit limit KES 0" },
    { userId: counter1.id, userName: counter1.name, userRole: counter1.role, action: "STOCK_ADJUSTED", details: "Adjusted stock for 'Kabras Sugar 50kg Bag' (+50 units). New stock: 140" },
    { userId: counter2.id, userName: counter2.name, userRole: counter2.role, action: "RETURN_PROCESSED", details: "Processed sales refund on Order #HW-20260725-1001 for KES 4,360 (Raha Wheat Flour 2 cartons). Reason: 'Transit splash damage'" },
    { userId: counter1.id, userName: counter1.name, userRole: counter1.role, action: "RETURN_PROCESSED", details: "Processed cash return on Order #HW-20260725-1004 for KES 4,600 (Ketepa Tea 1 box). Reason: 'Customer cash refund'" },
    { userId: admin.id, userName: admin.name, userRole: admin.role, action: "RETURN_PROCESSED", details: "Approved refund on Order #HW-20260725-1006 for KES 4,450 (Fresh Fri Oil 1 jerrican). Reason: 'Leaking seal'" },
  ];

  for (const log of auditLogsData) {
    await prisma.auditLog.create({ data: log });
  }

  console.log("🎉 PostgreSQL database successfully seeded with live wholesale data & sales refunds!");
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

