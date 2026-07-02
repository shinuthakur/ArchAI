import { Router } from "express";
import jwt from "jsonwebtoken";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const JWT_SECRET = process.env["JWT_SECRET"] || "archai-secret-key-2026";

const otpStore = new Map<string, { otp: string; expires: number; role?: string }>();

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 11) return `+91${digits.slice(1)}`;
  return digits.startsWith("+") ? phone : `+${digits}`;
}

function userResponse(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role,
    businessName: user.businessName,
    shopLocation: user.shopLocation,
    gstin: user.gstin,
  };
}

router.post("/send-otp", async (req, res) => {
  try {
    const { phone, role } = req.body as { phone: string; role?: string };

    if (!phone) return res.status(400).json({ error: "Phone number is required" });

    const normalizedPhone = normalizePhone(phone);
    if (normalizedPhone.replace(/\D/g, "").length < 10) {
      return res.status(400).json({ error: "Invalid phone number" });
    }

    const otp = generateOTP();
    const expires = Date.now() + 10 * 60 * 1000;

    otpStore.set(normalizedPhone, { otp, expires, role });
    console.log(`[ArchAI OTP] Phone: ${normalizedPhone}, OTP: ${otp}, Role: ${role ?? "buyer"}`);

    // Try Fast2SMS if API key is configured
    let smsSent = false;
    const smsKey = process.env["FAST2SMS_API_KEY"];
    if (smsKey) {
      try {
        const phoneDigits = normalizedPhone.replace(/^\+91/, "").replace(/\D/g, "");
        const smsResp = await fetch(
          `https://www.fast2sms.com/dev/bulkV2?authorization=${smsKey}&route=q&message=Your+ArchAI+verification+OTP+is+${otp}.+Valid+for+10+minutes.+Do+not+share+this+with+anyone.&language=english&flash=0&numbers=${phoneDigits}`
        );
        const smsData = (await smsResp.json()) as { return?: boolean; message?: string[] };
        if (smsData?.return === true) {
          smsSent = true;
          console.log(`[ArchAI SMS] OTP sent via Fast2SMS to ${phoneDigits}`);
        } else {
          console.warn("[ArchAI SMS] Fast2SMS response:", JSON.stringify(smsData));
        }
      } catch (smsErr) {
        console.warn("[ArchAI SMS] Fast2SMS request failed:", smsErr);
      }
    }

    return res.json({
      success: true,
      message: smsSent ? "OTP sent to your mobile number" : "OTP generated (check app for code)",
      sms_sent: smsSent,
      // Show OTP in response until SMS is fully configured — remove once FAST2SMS_API_KEY is set
      dev_otp: !smsSent ? otp : undefined,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to send OTP" });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const { phone, otp, name, role } = req.body as {
      phone: string; otp: string; name?: string; role?: string;
    };

    if (!phone || !otp) return res.status(400).json({ error: "Phone and OTP are required" });

    const normalizedPhone = normalizePhone(phone);
    const stored = otpStore.get(normalizedPhone);

    if (!stored) return res.status(401).json({ error: "OTP not found or expired. Please request a new one." });
    if (Date.now() > stored.expires) {
      otpStore.delete(normalizedPhone);
      return res.status(401).json({ error: "OTP has expired. Please request a new one." });
    }
    if (stored.otp !== otp.trim()) return res.status(401).json({ error: "Invalid OTP" });

    otpStore.delete(normalizedPhone);

    const resolvedRole = role || stored.role || "buyer";
    const existingUsers = await db.select().from(usersTable).where(eq(usersTable.phone, normalizedPhone)).limit(1);

    let user;
    if (existingUsers.length > 0) {
      user = existingUsers[0];
      const updates: Partial<typeof usersTable.$inferInsert> = {};
      if (name && !user.name) updates.name = name;
      if (Object.keys(updates).length > 0) {
        const updated = await db.update(usersTable).set(updates).where(eq(usersTable.id, user.id)).returning();
        user = updated[0];
      }
    } else {
      const [newUser] = await db.insert(usersTable).values({
        phone: normalizedPhone,
        name: name || null,
        role: resolvedRole,
      }).returning();
      user = newUser;
    }

    const token = jwt.sign(
      { id: user.id, phone: user.phone, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: "30d" }
    );

    return res.json({ token, user: userResponse(user), isNewUser: existingUsers.length === 0 });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Verification failed" });
  }
});

router.put("/seller-profile", async (req, res) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader?.startsWith("Bearer ")) return res.status(401).json({ error: "No token provided" });

    const token = authHeader.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as { id: number };

    const { name, businessName, shopLocation, gstin } = req.body as {
      name?: string; businessName?: string; shopLocation?: string; gstin?: string;
    };

    const [user] = await db.update(usersTable)
      .set({ name, businessName, shopLocation, gstin, role: "seller" })
      .where(eq(usersTable.id, payload.id))
      .returning();

    return res.json({ user: userResponse(user) });
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
});

router.get("/me", async (req, res) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader?.startsWith("Bearer ")) return res.status(401).json({ error: "No token provided" });

    const token = authHeader.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as { id: number };
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, payload.id)).limit(1);
    if (!user) return res.status(404).json({ error: "User not found" });

    return res.json(userResponse(user));
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
});

router.put("/update-name", async (req, res) => {
  try {
    const authHeader = req.headers["authorization"];
    if (!authHeader?.startsWith("Bearer ")) return res.status(401).json({ error: "No token provided" });

    const token = authHeader.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as { id: number };
    const { name } = req.body as { name: string };
    if (!name) return res.status(400).json({ error: "Name is required" });

    const [user] = await db.update(usersTable).set({ name }).where(eq(usersTable.id, payload.id)).returning();
    return res.json(userResponse(user));
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
});

export default router;
