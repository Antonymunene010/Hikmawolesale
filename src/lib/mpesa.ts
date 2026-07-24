/**
 * Safaricom Daraja API Helper for M-Pesa Payments (Hikma Wholesalers)
 */

interface StkPushParams {
  phoneNumber: string; // Format: 2547XXXXXXXX or 07XXXXXXXX
  amount: number;
  accountReference: string; // Order Number or Customer Name
  transactionDesc: string;
}

export function formatPhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) {
    cleaned = "254" + cleaned.slice(1);
  } else if (cleaned.startsWith("7") || cleaned.startsWith("1")) {
    cleaned = "254" + cleaned;
  }
  return cleaned;
}

export async function getDarajaAccessToken(): Promise<string | null> {
  const consumerKey = process.env.MPESA_CONSUMER_KEY;
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
  const env = process.env.MPESA_ENVIRONMENT || "sandbox";

  if (!consumerKey || !consumerSecret || consumerKey === "your_consumer_key") {
    console.warn("M-Pesa Consumer Key/Secret not set. STK Push will operate in mock mode.");
    return null;
  }

  const authUrl =
    env === "production"
      ? "https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
      : "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";

  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString("base64");

  try {
    const res = await fetch(authUrl, {
      headers: {
        Authorization: `Basic ${auth}`,
      },
    });

    const data = await res.json();
    return data.access_token || null;
  } catch (error) {
    console.error("Daraja OAuth Error:", error);
    return null;
  }
}

export async function initiateStkPush(params: StkPushParams) {
  const token = await getDarajaAccessToken();
  const formattedPhone = formatPhoneNumber(params.phoneNumber);
  const timestamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);

  const shortcode = process.env.MPESA_BUSINESS_SHORTCODE || "174379";
  const passkey = process.env.MPESA_PASSKEY || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919";
  const callbackUrl = process.env.MPESA_CALLBACK_URL || "http://localhost:3000/api/payments/mpesa/callback";
  const env = process.env.MPESA_ENVIRONMENT || "sandbox";

  // Mock mode for local testing without active Daraja credentials
  if (!token) {
    console.log(`[M-PESA MOCK STK PUSH] Initiated for KES ${params.amount} to ${formattedPhone}`);
    return {
      success: true,
      isMock: true,
      CheckoutRequestID: `ws_CO_MOCK_${Date.now()}`,
      ResponseDescription: "Success. Request accepted for processing (Mock)",
      CustomerMessage: `STK Push prompt sent to ${formattedPhone} for KES ${params.amount}`,
    };
  }

  const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");

  const stkUrl =
    env === "production"
      ? "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
      : "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest";

  const payload = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.round(params.amount),
    PartyA: formattedPhone,
    PartyB: shortcode,
    PhoneNumber: formattedPhone,
    CallBackURL: callbackUrl,
    AccountReference: params.accountReference.slice(0, 12),
    TransactionDesc: params.transactionDesc.slice(0, 13),
  };

  try {
    const res = await fetch(stkUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (data.ResponseCode === "0") {
      return {
        success: true,
        isMock: false,
        CheckoutRequestID: data.CheckoutRequestID,
        ResponseDescription: data.ResponseDescription,
        CustomerMessage: data.CustomerMessage,
      };
    } else {
      return {
        success: false,
        isMock: false,
        error: data.errorMessage || data.ResponseDescription,
      };
    }
  } catch (error: any) {
    console.error("STK Push Error:", error);
    return { success: false, error: error.message };
  }
}
