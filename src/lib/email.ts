import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY || "re_dummy");
const FROM_EMAIL = process.env.EMAIL_FROM || "Hikma Wholesalers <orders@hikmawholesalers.com>";

export async function sendOrderConfirmationEmail(to: string, order: {
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  items: Array<{ productName: string; quantity: number; unitPrice: number; totalPrice: number }>;
  paymentMethod: string;
  paymentStatus: string;
}) {
  if (!to || !to.includes("@")) return { success: false, reason: "No valid email" };

  const itemsHtml = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding: 6px 0; border-bottom: 1px solid #eee;">${item.productName}</td>
          <td style="padding: 6px 0; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
          <td style="padding: 6px 0; border-bottom: 1px solid #eee; text-align: right;">KES ${item.unitPrice.toLocaleString()}</td>
          <td style="padding: 6px 0; border-bottom: 1px solid #eee; text-align: right;">KES ${item.totalPrice.toLocaleString()}</td>
        </tr>`
    )
    .join("");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1e293b; line-height: 1.5;">
      <div style="background: #0f172a; color: white; padding: 20px; text-align: center; border-radius: 6px 6px 0 0;">
        <h2 style="margin: 0; font-size: 22px; font-weight: 700;">HIKMA WHOLESALERS</h2>
        <p style="margin: 4px 0 0 0; font-size: 13px; color: #94a3b8;">Lamu Town | Tel: 0116261116</p>
      </div>
      <div style="padding: 24px; border: 1px solid #e2e8f0; border-top: none; background: #ffffff;">
        <h3 style="margin-top: 0; color: #059669;">Order Confirmation #${order.orderNumber}</h3>
        <p>Dear <strong>${order.customerName}</strong>,</p>
        <p>Thank you for your order with Hikma Wholesalers. Below are your order details:</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
          <thead>
            <tr style="background: #f8fafc; text-align: left;">
              <th style="padding: 8px 0; border-bottom: 2px solid #cbd5e1;">Item</th>
              <th style="padding: 8px 0; border-bottom: 2px solid #cbd5e1; text-align: center;">Qty</th>
              <th style="padding: 8px 0; border-bottom: 2px solid #cbd5e1; text-align: right;">Price</th>
              <th style="padding: 8px 0; border-bottom: 2px solid #cbd5e1; text-align: right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div style="text-align: right; margin-top: 16px; border-top: 2px solid #0f172a; padding-top: 12px;">
          <p style="font-size: 18px; font-weight: bold; margin: 0;">Total Amount: KES ${order.totalAmount.toLocaleString()}</p>
          <p style="margin: 4px 0 0 0; color: #64748b; font-size: 13px;">Payment Method: ${order.paymentMethod} | Status: ${order.paymentStatus}</p>
        </div>

        <p style="margin-top: 30px; font-size: 13px; color: #64748b;">
          If you have questions about this order, please call us at <strong>0116261116</strong>.
        </p>
      </div>
    </div>
  `;

  try {
    const data = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject: `Order Confirmation #${order.orderNumber} - Hikma Wholesalers`,
      html,
    });
    return { success: true, data };
  } catch (error) {
    console.error("Email send error:", error);
    return { success: false, error };
  }
}

export async function sendLowStockAlertEmail(adminEmail: string, products: Array<{ name: string; sku: string; stockQuantity: number; reorderLevel: number }>) {
  if (!adminEmail) return;

  const rows = products
    .map(
      (p) =>
        `<tr>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${p.name} (${p.sku})</td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd; color: #dc2626; font-weight: bold;">${p.stockQuantity}</td>
          <td style="padding: 8px; border-bottom: 1px solid #ddd;">${p.reorderLevel}</td>
        </tr>`
    )
    .join("");

  const html = `
    <div style="font-family: Arial, sans-serif; padding: 20px;">
      <h2 style="color: #dc2626;">Low Stock Alert — Hikma Wholesalers</h2>
      <p>The following items are running below reorder levels and need restocking:</p>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f1f5f9;">
            <th style="padding: 8px; text-align: left;">Product</th>
            <th style="padding: 8px; text-align: left;">Current Stock</th>
            <th style="padding: 8px; text-align: left;">Reorder Level</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to: [adminEmail],
      subject: `⚠️ Low Stock Alert (${products.length} items) - Hikma Wholesalers`,
      html,
    });
  } catch (error) {
    console.error("Low stock email error:", error);
  }
}
