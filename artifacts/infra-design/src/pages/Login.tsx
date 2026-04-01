import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, ArrowRight, ChevronLeft, Home, CheckCircle, RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type Step = "phone" | "otp" | "name";

export default function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();

  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [isNewUser, setIsNewUser] = useState(false);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendTimer > 0) {
      const t = setTimeout(() => setResendTimer((v) => v - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendTimer]);

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!phone.trim()) { setError("Please enter your phone number"); return; }

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) { setError("Please enter a valid 10-digit phone number"); return; }

    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${BASE}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json() as { success?: boolean; dev_otp?: string; error?: string };

      if (!res.ok) { setError(data.error || "Failed to send OTP"); return; }

      if (data.dev_otp) setDevOtp(data.dev_otp);
      setStep("otp");
      setResendTimer(30);
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const otpValue = otp.join("");
    if (otpValue.length < 6) { setError("Please enter the 6-digit OTP"); return; }

    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: otpValue }),
      });
      const data = await res.json() as {
        token?: string;
        user?: { id: number; name: string | null; phone: string };
        error?: string;
      };

      if (!res.ok) { setError(data.error || "Invalid OTP"); return; }

      if (data.token && data.user) {
        if (!data.user.name) {
          setIsNewUser(true);
          setStep("name");
          return;
        }
        login(data.token, data.user);
        setLocation("/");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError("Please enter your name"); return; }

    setError("");
    setLoading(true);

    try {
      const verifyRes = await fetch(`${BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: otp.join(""), name: name.trim() }),
      });

      if (!verifyRes.ok) {
        const d = await verifyRes.json() as { error?: string };
        setError(d.error || "Failed");
        return;
      }

      const d = await verifyRes.json() as {
        token?: string;
        user?: { id: number; name: string | null; phone: string };
      };

      if (d.token && d.user) {
        login(d.token, { ...d.user, name: name.trim() });
        setLocation("/");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-3xl p-8 shadow-2xl"
        >
          <Link href="/" className="flex items-center gap-3 mb-8 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg">
              <Home className="w-5 h-5 text-white" />
            </div>
            <span className="font-display font-bold text-xl text-foreground">
              Arch<span className="text-primary">AI</span>
            </span>
          </Link>

          <AnimatePresence mode="wait">
            {step === "phone" && (
              <motion.div key="phone" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h1 className="text-3xl font-bold text-foreground mb-2">Welcome to ArchAI</h1>
                <p className="text-muted-foreground mb-8">Enter your phone number to get started</p>

                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>
                )}

                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Phone Number</label>
                    <div className="relative flex">
                      <div className="flex items-center px-4 bg-muted border border-border border-r-0 rounded-l-xl text-foreground font-medium text-sm">
                        🇮🇳 +91
                      </div>
                      <input
                        type="tel"
                        placeholder="98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        required
                        className="flex-1 px-4 py-3 bg-background border border-border rounded-r-xl focus:outline-none focus:ring-2 focus:ring-primary text-foreground text-lg tracking-widest"
                        maxLength={10}
                        autoFocus
                      />
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">We'll send a 6-digit OTP to verify your number</p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || phone.replace(/\D/g, "").length < 10}
                    className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-primary to-accent text-white hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? "Sending OTP..." : (
                      <>Get OTP <ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                </form>

                <p className="text-center text-xs text-muted-foreground mt-6">
                  By continuing, you agree to ArchAI's Terms of Service & Privacy Policy
                </p>
              </motion.div>
            )}

            {step === "otp" && (
              <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <button onClick={() => { setStep("phone"); setError(""); setOtp(["","","","","",""]); }} className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-6 transition-colors text-sm">
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>

                <h1 className="text-3xl font-bold text-foreground mb-2">Enter OTP</h1>
                <p className="text-muted-foreground mb-1">
                  Sent to <span className="font-semibold text-foreground">+91 {phone}</span>
                </p>

                {devOtp && (
                  <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                    <p className="text-amber-800 text-sm font-medium">📱 Demo OTP: <span className="font-bold text-lg tracking-widest">{devOtp}</span></p>
                    <p className="text-amber-700 text-xs mt-1">In production, this would be sent via SMS</p>
                  </div>
                )}

                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>
                )}

                <form onSubmit={handleVerifyOtp} className="space-y-6">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-3 block">6-digit OTP</label>
                    <div className="flex gap-2 justify-center">
                      {otp.map((digit, i) => (
                        <input
                          key={i}
                          ref={(el) => { otpRefs.current[i] = el; }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(i, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(i, e)}
                          className="w-12 h-14 text-center text-xl font-bold bg-background border-2 border-border rounded-xl focus:outline-none focus:border-primary text-foreground transition-colors"
                        />
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otp.join("").length < 6}
                    className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-primary to-accent text-white hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? "Verifying..." : (
                      <><CheckCircle className="w-4 h-4" /> Verify OTP</>
                    )}
                  </button>
                </form>

                <div className="mt-4 text-center">
                  {resendTimer > 0 ? (
                    <p className="text-sm text-muted-foreground">Resend OTP in <span className="font-bold text-foreground">{resendTimer}s</span></p>
                  ) : (
                    <button onClick={handleSendOtp} className="flex items-center gap-1 text-primary hover:underline text-sm font-semibold mx-auto">
                      <RefreshCw className="w-3.5 h-3.5" /> Resend OTP
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {step === "name" && (
              <motion.div key="name" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h1 className="text-3xl font-bold text-foreground mb-2 text-center">Welcome!</h1>
                <p className="text-muted-foreground mb-8 text-center">What should we call you?</p>

                {error && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>
                )}

                <form onSubmit={handleSaveName} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Your Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Raj Sharma"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      autoFocus
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-foreground text-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading || !name.trim()}
                    className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-primary to-accent text-white hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2"
                  >
                    {loading ? "Setting up..." : (
                      <>Let's go! <ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-8 pt-6 border-t border-border flex items-center gap-3">
            <Phone className="w-4 h-4 text-primary" />
            <p className="text-xs text-muted-foreground">
              Secure OTP verification. No password required.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
