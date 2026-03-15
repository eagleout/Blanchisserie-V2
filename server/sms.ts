import axios from "axios";

interface SmsConfig {
  accountSid: string;
  authToken: string;
  fromNumber: string;
}

function getConfig(): SmsConfig | null {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_PHONE_NUMBER;
  if (!accountSid || !authToken || !fromNumber) return null;
  return { accountSid, authToken, fromNumber };
}

export async function sendSms(to: string, body: string): Promise<boolean> {
  const config = getConfig();
  if (!config) {
    console.warn("[SMS] Twilio not configured, skipping SMS");
    return false;
  }

  // Normalize phone number to E.164 format
  let phone = to.replace(/\s/g, "");
  if (phone.startsWith("0")) {
    phone = "+33" + phone.slice(1);
  }
  if (!phone.startsWith("+")) {
    phone = "+33" + phone;
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`;
    const { data } = await axios.post(
      url,
      new URLSearchParams({
        To: phone,
        From: config.fromNumber,
        Body: body,
      }).toString(),
      {
        auth: { username: config.accountSid, password: config.authToken },
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }
    );
    console.log("[SMS] Sent successfully, SID:", data.sid);
    return true;
  } catch (err: any) {
    console.error("[SMS] Failed:", err.response?.data?.message || err.message);
    return false;
  }
}

export async function sendOrderConfirmationSms(
  phone: string,
  orderNumber: string,
  pickupDate: string,
): Promise<boolean> {
  const body = `OMA SERVICES : votre commande n\u00b0${orderNumber} est confirm\u00e9e. Collecte pr\u00e9vue le ${pickupDate}. Merci pour votre confiance.`;
  return sendSms(phone, body);
}

export async function sendStatusUpdateSms(
  phone: string,
  orderNumber: string,
  statusLabel: string,
): Promise<boolean> {
  const body = `OMA SERVICES : votre commande n\u00b0${orderNumber} est d\u00e9sormais "${statusLabel}". Merci de votre confiance.`;
  return sendSms(phone, body);
}
