import { describe, expect, it, vi } from "vitest";

// Test email module structure
describe("email module", () => {
  it("exports sendOrderConfirmationEmail function", async () => {
    const mod = await import("./email");
    expect(typeof mod.sendOrderConfirmationEmail).toBe("function");
  });

  it("exports sendStatusUpdateEmail function", async () => {
    const mod = await import("./email");
    expect(typeof mod.sendStatusUpdateEmail).toBe("function");
  });

  it("returns false when RESEND_API_KEY is not set", async () => {
    const originalKey = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    
    // Re-import to get fresh module
    const { sendOrderConfirmationEmail } = await import("./email");
    const result = await sendOrderConfirmationEmail({
      orderNumber: "TEST-001",
      customerName: "Test",
      customerEmail: "test@test.com",
      customerPhone: "0612345678",
      addressStreet: "10 Rue de Test",
      addressPostalCode: "75012",
      addressCity: "Paris",
      pickupDate: "lundi 16 mars",
      pickupSlot: "10:00 - 12:00",
      deliveryDate: "mardi 17 mars",
      deliverySlot: "14:00 - 16:00",
      items: [{ serviceName: "Lavage", quantity: 1, totalPrice: 8.90 }],
      subtotal: 8.90,
      deliveryFee: 0,
      serviceFee: 0,
      total: 8.90,
    });
    
    // Should return false since no API key
    expect(result).toBe(false);
    
    if (originalKey) process.env.RESEND_API_KEY = originalKey;
  });
});

// Test SMS module structure
describe("sms module", () => {
  it("exports sendOrderConfirmationSms function", async () => {
    const mod = await import("./sms");
    expect(typeof mod.sendOrderConfirmationSms).toBe("function");
  });

  it("exports sendStatusUpdateSms function", async () => {
    const mod = await import("./sms");
    expect(typeof mod.sendStatusUpdateSms).toBe("function");
  });

  it("returns false when Twilio is not configured", async () => {
    const origSid = process.env.TWILIO_ACCOUNT_SID;
    const origToken = process.env.TWILIO_AUTH_TOKEN;
    const origPhone = process.env.TWILIO_PHONE_NUMBER;
    
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    delete process.env.TWILIO_PHONE_NUMBER;
    
    const { sendSms } = await import("./sms");
    const result = await sendSms("+33612345678", "Test message");
    expect(result).toBe(false);
    
    if (origSid) process.env.TWILIO_ACCOUNT_SID = origSid;
    if (origToken) process.env.TWILIO_AUTH_TOKEN = origToken;
    if (origPhone) process.env.TWILIO_PHONE_NUMBER = origPhone;
  });
});

// Test router integration
describe("router email/sms integration", () => {
  it("routers.ts imports email and sms modules", async () => {
    const routerSource = await import("fs").then(fs => 
      fs.readFileSync("server/routers.ts", "utf-8")
    );
    expect(routerSource).toContain('import { sendOrderConfirmationEmail');
    expect(routerSource).toContain('import { sendOrderConfirmationSms');
  });

  it("order creation triggers email and sms calls", async () => {
    const routerSource = await import("fs").then(fs => 
      fs.readFileSync("server/routers.ts", "utf-8")
    );
    expect(routerSource).toContain("sendOrderConfirmationEmail(");
    expect(routerSource).toContain("sendOrderConfirmationSms(");
  });

  it("status update triggers email and sms calls", async () => {
    const routerSource = await import("fs").then(fs => 
      fs.readFileSync("server/routers.ts", "utf-8")
    );
    expect(routerSource).toContain("sendStatusUpdateEmail(");
    expect(routerSource).toContain("sendStatusUpdateSms(");
  });
});
