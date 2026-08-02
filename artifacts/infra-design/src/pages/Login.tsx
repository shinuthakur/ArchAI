import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Phone, ArrowRight, ChevronLeft, Home, CheckCircle, RefreshCw,
  ShoppingBag, User, Building2, MapPin, FileText, Store,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type Step = "role" | "phone" | "otp" | "buyer-name" | "seller-profile";
type Role = "buyer" | "seller";

export default function Login() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();

  const [step, setStep] = useState<Step>("role");
  const [role, setRole] = useState<Role>("buyer");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [userId, setUserId] = useState<number | null>(null);

  // Buyer name
  const [buyerName, setBuyerName] = useState("");

  // Seller profile
  const [sellerName, setSellerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [shopLocation, setShopLocation] = useState("");
  const [gstin, setGstin] = useState("");

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendTimer > 0) {
      const t = setTimeout(() => setResendTimer((v) => v - 1), 1000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [resendTimer]);

  const handleRoleSelect = (r: Role) => {
    setRole(r);
    setStep("phone");
    setError("");
  };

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
        body: JSON.stringify({ phone, role }),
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
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus();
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
        body: JSON.stringify({ phone, otp: otpValue, role }),
      });
      const data = await res.json() as {
        token?: string;
        user?: { id: number; name: string | null; phone: string; role: string; businessName?: string | null };
        isNewUser?: boolean;
        error?: string;
      };
      if (!res.ok) { setError(data.error || "Invalid OTP"); return; }

      if (data.token && data.user) {
        setAuthToken(data.token);
        setUserId(data.user.id);

        const isNew = data.isNewUser || !data.user.name;
        const isSeller = role === "seller" || data.user.role === "seller";
        const hasSellerProfile = !!(data.user.businessName);

        if (isSeller && (isNew || !hasSellerProfile)) {
          setStep("seller-profile");
        } else if (!isSeller && isNew) {
          setStep("buyer-name");
        } else {
          login(data.token, data.user);
          setLocation("/");
        }
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBuyerName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim()) { setError("Please enter your name"); return; }
    if (!authToken) return;

    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/auth/update-name`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({ name: buyerName.trim() }),
      });
      const data = await res.json() as { id: number; name: string | null; phone: string; role: string };
      if (!res.ok) { setError("Failed to save name"); return; }
      login(authToken, data);
      setLocation("/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSellerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerName.trim()) { setError("Please enter your name"); return; }
    if (!businessName.trim()) { setError("Please enter your business/shop name"); return; }
    if (!shopLocation.trim()) { setError("Please enter your shop location"); return; }
    if (!authToken) return;

    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/auth/seller-profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          name: sellerName.trim(),
          businessName: businessName.trim(),
          shopLocation: shopLocation.trim(),
          gstin: gstin.trim() || null,
        }),
      });
      const data = await res.json() as { user?: { id: number; name: string | null; phone: string; role: string } };
      if (!res.ok) { setError("Failed to save profile"); return; }
      if (data.user) {
        login(authToken, data.user);
        setLocation("/");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const cardClass = "bg-card border border-border rounded-3xl p-8 shadow-2xl w-full max-w-md";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <AnimatePresence mode="wait">

          {/* ── ROLE SELECTION ── */}
          {step === "role" && (
            <motion.div key="role" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className={cardClass}>
              <Link href="/" className="flex items-center gap-3 mb-8 group">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center shadow-lg">
                  <Home className="w-5 h-5 text-white" />
                </div>
                <span className="font-display font-bold text-xl">Arch<span className="text-primary">AI</span></span>
              </Link>

              <h1 className="text-3xl font-bold mb-2">Welcome to ArchAI</h1>
              <p className="text-muted-foreground mb-8">How would you like to continue?</p>

              <div className="space-y-4">
                <button
                  onClick={() => handleRoleSelect("buyer")}
                  className="w-full group relative flex items-start gap-5 p-5 rounded-2xl border-2 border-border hover:border-primary bg-background hover:bg-primary/5 transition-all duration-200 text-left"
                >
                  <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <User className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">I'm a Buyer</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">Looking to design my home or project</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {["Mobile OTP", "Google Sign-in"].map(t => (
                        <span key={t} className="text-[11px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">{t}</span>
                      ))}
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary absolute right-5 top-1/2 -translate-y-1/2 transition-colors" />
                </button>

                <button
                  onClick={() => handleRoleSelect("seller")}
                  className="w-full group relative flex items-start gap-5 p-5 rounded-2xl border-2 border-border hover:border-amber-500 bg-background hover:bg-amber-50 transition-all duration-200 text-left"
                >
                  <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                    <Store className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-foreground">I'm a Seller / Vendor</h3>
                    <p className="text-sm text-muted-foreground mt-0.5">List my building materials or services</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {["Mobile OTP", "Business Profile", "GSTIN"].map(t => (
                        <span key={t} className="text-[11px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">{t}</span>
                      ))}
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-amber-500 absolute right-5 top-1/2 -translate-y-1/2 transition-colors" />
                </button>
              </div>

              <p className="text-center text-xs text-muted-foreground mt-8">
                By continuing, you agree to ArchAI's Terms of Service & Privacy Policy
              </p>
            </motion.div>
          )}

          {/* ── PHONE ── */}
          {step === "phone" && (
            <motion.div key="phone" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className={cardClass}>
              <button onClick={() => { setStep("role"); setError(""); }} className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-6 transition-colors text-sm">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>

              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-5 ${role === "seller" ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"}`}>
                {role === "seller" ? <Store className="w-6 h-6" /> : <User className="w-6 h-6" />}
              </div>

              <h1 className="text-3xl font-bold mb-2">{role === "seller" ? "Seller Login" : "Buyer Login"}</h1>
              <p className="text-muted-foreground mb-8">Enter your mobile number to receive OTP</p>

              {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>}

              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Phone Number</label>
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
                  className={`w-full py-3.5 rounded-xl font-bold text-white hover:shadow-lg transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                    role === "seller"
                      ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:shadow-amber-500/30"
                      : "bg-gradient-to-r from-primary to-accent hover:shadow-primary/30"
                  }`}
                >
                  {loading ? "Sending OTP..." : <><Phone className="w-4 h-4" /> Get OTP</>}
                </button>
              </form>
            </motion.div>
          )}

          {/* ── OTP ── */}
          {step === "otp" && (
            <motion.div key="otp" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className={cardClass}>
              <button onClick={() => { setStep("phone"); setError(""); setOtp(["","","","","",""]); }} className="flex items-center gap-1 text-muted-foreground hover:text-foreground mb-6 transition-colors text-sm">
                <ChevronLeft className="w-4 h-4" /> Back
              </button>

              <h1 className="text-3xl font-bold mb-2">Enter OTP</h1>
              <p className="text-muted-foreground mb-1">Sent to <span className="font-semibold text-foreground">+91 {phone}</span></p>

              {devOtp && (
                <div className="mb-4 p-3 bg-amber-50 border-2 border-amber-400 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-amber-900 text-xs font-semibold uppercase tracking-wide mb-1">🔐 Your OTP (Dev Mode)</p>
                      <p className="text-amber-900 font-black text-2xl tracking-[0.3em]">{devOtp}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const digits = devOtp.split("");
                        setOtp(digits);
                        otpRefs.current[5]?.focus();
                      }}
                      className="ml-3 px-3 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-lg hover:bg-amber-600 transition-colors shrink-0"
                    >
                      Auto-fill
                    </button>
                  </div>
                  <p className="text-amber-700 text-xs mt-2">SMS delivery will be added before going live</p>
                </div>
              )}

              {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>}

              <form onSubmit={handleVerifyOtp} className="space-y-6">
                <div>
                  <label className="text-sm font-medium mb-3 block">6-digit OTP</label>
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
                  className={`w-full py-3.5 rounded-xl font-bold text-white transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
                    role === "seller"
                      ? "bg-gradient-to-r from-amber-500 to-orange-500"
                      : "bg-gradient-to-r from-primary to-accent"
                  }`}
                >
                  {loading ? "Verifying..." : <><CheckCircle className="w-4 h-4" /> Verify OTP</>}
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

          {/* ── BUYER: NAME ── */}
          {step === "buyer-name" && (
            <motion.div key="buyer-name" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className={cardClass}>
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h1 className="text-3xl font-bold mb-2 text-center">Welcome!</h1>
              <p className="text-muted-foreground mb-8 text-center">What should we call you?</p>

              {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>}

              <form onSubmit={handleSaveBuyerName} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Your Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="e.g. Raj Sharma"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      required autoFocus
                      className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-foreground text-lg"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading || !buyerName.trim()}
                  className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-primary to-accent text-white hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loading ? "Setting up..." : <>Let's go! <ArrowRight className="w-4 h-4" /></>}
                </button>
              </form>
            </motion.div>
          )}

          {/* ── SELLER: BUSINESS PROFILE ── */}
          {step === "seller-profile" && (
            <motion.div key="seller-profile" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className={cardClass}>
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Store className="w-8 h-8 text-amber-600" />
              </div>
              <h1 className="text-2xl font-bold mb-1 text-center">Business Profile</h1>
              <p className="text-muted-foreground text-sm mb-6 text-center">Tell us about your business to get started</p>

              {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">{error}</div>}

              <form onSubmit={handleSaveSellerProfile} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Owner / Contact Name <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text" placeholder="e.g. Ramesh Gupta"
                      value={sellerName} onChange={(e) => setSellerName(e.target.value)}
                      required autoFocus
                      className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 text-foreground"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">Business / Shop Name <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text" placeholder="e.g. Gupta Cement & Hardware"
                      value={businessName} onChange={(e) => setBusinessName(e.target.value)}
                      required
                      className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 text-foreground"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">Shop / Office Location <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text" placeholder="e.g. Sector 15, Noida, UP"
                      value={shopLocation} onChange={(e) => setShopLocation(e.target.value)}
                      required
                      className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 text-foreground"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    GSTIN <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <div className="relative">
                    <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text" placeholder="e.g. 09AABCU9603R1Z2"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase().slice(0, 15))}
                      className="w-full pl-11 pr-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 text-foreground font-mono tracking-wide"
                      maxLength={15}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">15-character GST Identification Number</p>
                </div>

                <button
                  type="submit"
                  disabled={loading || !sellerName.trim() || !businessName.trim() || !shopLocation.trim()}
                  className="w-full py-3.5 rounded-xl font-bold bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-lg hover:shadow-amber-500/30 transition-all active:scale-95 disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
                >
                  {loading ? "Saving..." : <><ShoppingBag className="w-4 h-4" /> Complete Registration</>}
                </button>
              </form>

              <p className="text-xs text-muted-foreground text-center mt-4">
                You can update your business details anytime from your profile
              </p>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
