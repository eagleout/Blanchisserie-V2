import { Resend } from "resend";

let _resend: Resend | null = null;

function getResend(): Resend | null {
  if (!_resend && process.env.RESEND_API_KEY) {
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "OMA SERVICES <onboarding@resend.dev>";

interface OrderConfirmationData {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressStreet: string;
  addressPostalCode: string;
  addressCity: string;
  pickupDate: string;
  pickupSlot: string;
  deliveryDate: string;
  deliverySlot: string;
  items: Array<{
    serviceName: string;
    itemName?: string | null;
    quantity: number;
    weight?: number | null;
    totalPrice: number;
  }>;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  total: number;
}

export async function sendOrderConfirmationEmail(data: OrderConfirmationData): Promise<boolean> {
  const resend = getResend();
  if (!resend) {
    console.warn("[Email] Resend not configured, skipping email");
    return false;
  }

  const itemsHtml = data.items.map(item => {
    const name = item.itemName ? `${item.serviceName} - ${item.itemName}` : item.serviceName;
    const qty = item.weight ? `${item.weight} kg` : `x${item.quantity}`;
    return `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee;">${name}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:center;">${qty}</td><td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;">${item.totalPrice.toFixed(2)}\u20ac</td></tr>`;
  }).join("");

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f3ef;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#fff;">
    <!-- Header -->
    <div style="background:#0a2a5c;padding:32px 24px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:24px;letter-spacing:1px;">OMA SERVICES</h1>
      <p style="color:#c9a96e;margin:4px 0 0;font-size:13px;text-transform:uppercase;letter-spacing:2px;">Pressing Premium</p>
    </div>
    
    <!-- Content -->
    <div style="padding:32px 24px;">
      <h2 style="color:#0a2a5c;margin:0 0 8px;font-size:20px;">Commande confirm\u00e9e</h2>
      <p style="color:#666;margin:0 0 24px;font-size:15px;">Merci ${data.customerName}, votre commande a bien \u00e9t\u00e9 enregistr\u00e9e.</p>
      
      <!-- Order Number -->
      <div style="background:#f5f3ef;border-radius:8px;padding:16px;text-align:center;margin-bottom:24px;">
        <p style="color:#888;margin:0;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Num\u00e9ro de commande</p>
        <p style="color:#0a2a5c;margin:4px 0 0;font-size:22px;font-weight:700;">${data.orderNumber}</p>
      </div>
      
      <!-- Schedule -->
      <div style="display:flex;gap:16px;margin-bottom:24px;">
        <div style="flex:1;background:#f0f7ff;border-radius:8px;padding:16px;">
          <p style="color:#0a2a5c;margin:0;font-size:12px;font-weight:600;text-transform:uppercase;">Collecte</p>
          <p style="color:#333;margin:4px 0 0;font-size:14px;font-weight:600;">${data.pickupDate}</p>
          <p style="color:#666;margin:2px 0 0;font-size:13px;">${data.pickupSlot}</p>
        </div>
        <div style="flex:1;background:#f0f7ff;border-radius:8px;padding:16px;">
          <p style="color:#0a2a5c;margin:0;font-size:12px;font-weight:600;text-transform:uppercase;">Livraison</p>
          <p style="color:#333;margin:4px 0 0;font-size:14px;font-weight:600;">${data.deliveryDate}</p>
          <p style="color:#666;margin:2px 0 0;font-size:13px;">${data.deliverySlot}</p>
        </div>
      </div>
      
      <!-- Address -->
      <div style="margin-bottom:24px;">
        <p style="color:#0a2a5c;font-size:13px;font-weight:600;margin:0 0 4px;text-transform:uppercase;">Adresse</p>
        <p style="color:#333;margin:0;font-size:14px;">${data.addressStreet}, ${data.addressPostalCode} ${data.addressCity}</p>
      </div>
      
      <!-- Items -->
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        <thead>
          <tr style="background:#f5f3ef;">
            <th style="padding:10px 12px;text-align:left;font-size:12px;color:#888;text-transform:uppercase;">Service</th>
            <th style="padding:10px 12px;text-align:center;font-size:12px;color:#888;text-transform:uppercase;">Qt\u00e9</th>
            <th style="padding:10px 12px;text-align:right;font-size:12px;color:#888;text-transform:uppercase;">Prix</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      
      <!-- Total -->
      <div style="border-top:2px solid #0a2a5c;padding-top:16px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
          <span style="color:#666;font-size:14px;">Sous-total</span>
          <span style="color:#333;font-size:14px;">${data.subtotal.toFixed(2)}\u20ac</span>
        </div>
        ${data.serviceFee > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span style="color:#666;font-size:14px;">Frais de service</span><span style="color:#333;font-size:14px;">${data.serviceFee.toFixed(2)}\u20ac</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
          <span style="color:#666;font-size:14px;">Livraison</span>
          <span style="color:#22c55e;font-size:14px;font-weight:600;">${data.deliveryFee > 0 ? data.deliveryFee.toFixed(2) + "\u20ac" : "Gratuite"}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid #eee;">
          <span style="color:#0a2a5c;font-size:18px;font-weight:700;">Total</span>
          <span style="color:#0a2a5c;font-size:18px;font-weight:700;">${data.total.toFixed(2)}\u20ac</span>
        </div>
      </div>
    </div>
    
    <!-- Footer -->
    <div style="background:#f5f3ef;padding:24px;text-align:center;">
      <p style="color:#0a2a5c;margin:0 0 4px;font-size:14px;font-weight:600;">OMA SERVICES</p>
      <p style="color:#888;margin:0;font-size:12px;">66 boulevard Soult, 75012 Paris</p>
      <p style="color:#888;margin:4px 0 0;font-size:12px;">contact@omaservices.fr | 01 XX XX XX XX</p>
    </div>
  </div>
</body>
</html>`;

  try {
    const { data: result, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [data.customerEmail],
      subject: `OMA SERVICES - Confirmation de commande ${data.orderNumber}`,
      html,
    });

    if (error) {
      console.error("[Email] Send failed:", error);
      return false;
    }
    console.log("[Email] Confirmation sent:", result?.id, "to:", data.customerEmail);
    return true;
  } catch (err) {
    console.error("[Email] Exception:", err);
    return false;
  }
}

export async function sendStatusUpdateEmail(
  customerEmail: string,
  customerName: string,
  orderNumber: string,
  status: string,
  statusLabel: string,
): Promise<boolean> {
  const resend = getResend();
  if (!resend || !customerEmail) return false;

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f3ef;font-family:'Helvetica Neue',Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#fff;">
    <div style="background:#0a2a5c;padding:24px;text-align:center;">
      <h1 style="color:#fff;margin:0;font-size:22px;">OMA SERVICES</h1>
    </div>
    <div style="padding:32px 24px;text-align:center;">
      <h2 style="color:#0a2a5c;margin:0 0 16px;">Mise \u00e0 jour de votre commande</h2>
      <div style="background:#f5f3ef;border-radius:8px;padding:16px;margin-bottom:16px;">
        <p style="color:#888;margin:0;font-size:12px;">Commande</p>
        <p style="color:#0a2a5c;margin:4px 0;font-size:18px;font-weight:700;">${orderNumber}</p>
      </div>
      <p style="color:#333;font-size:16px;margin:0 0 8px;">Bonjour ${customerName},</p>
      <p style="color:#666;font-size:15px;margin:0;">Votre commande est d\u00e9sormais au statut :</p>
      <div style="background:#0a2a5c;color:#fff;display:inline-block;padding:8px 24px;border-radius:20px;margin:16px 0;font-weight:600;">${statusLabel}</div>
    </div>
    <div style="background:#f5f3ef;padding:16px;text-align:center;">
      <p style="color:#888;margin:0;font-size:12px;">OMA SERVICES \u2022 66 boulevard Soult, 75012 Paris</p>
    </div>
  </div>
</body>
</html>`;

  try {
    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [customerEmail],
      subject: `OMA SERVICES - Commande ${orderNumber} : ${statusLabel}`,
      html,
    });
    if (error) {
      console.error("[Email] Status update failed:", error);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[Email] Exception:", err);
    return false;
  }
}
