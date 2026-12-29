import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Lock, Phone, KeyRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../api/client";

export function LoginPage() {
  const { user, loginWithPin, loginWithOtp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"pin" | "otp">("pin");
  const [mobile, setMobile] = useState("");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devHint, setDevHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleRequestOtp = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; dev_otp?: string }>("/api/v1/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ mobile }),
      });
      setOtpSent(true);
      if (res.dev_otp) setDevHint(`Dev OTP: ${res.dev_otp}`);
    } catch (err: any) {
      setError(err.message || "Failed to send OTP");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "pin") {
        await loginWithPin(mobile, pin);
      } else {
        await loginWithOtp(mobile, otp);
      }
      navigate("/");
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-sky-50 to-emerald-50 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-100 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/sri-raghava-logo.png"
            alt="Sri Raghava Biotech Private Limited"
            className="h-24 w-auto object-contain mb-3"
          />
          <h1 className="text-xl font-bold text-[#005A9C]">Farmer Credit Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Shared credit-information platform for Dealers &amp; Company Admin
          </p>
        </div>

        <div className="flex rounded-lg bg-slate-100 p-1 mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("pin");
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition ${
              mode === "pin" ? "bg-white text-[#005A9C] shadow-sm" : "text-slate-600"
            }`}
          >
            Mobile + PIN
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("otp");
              setError(null);
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition ${
              mode === "otp" ? "bg-white text-[#005A9C] shadow-sm" : "text-slate-600"
            }`}
          >
            Mobile OTP
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
        {devHint && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
            {devHint}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
              />
            </div>
          </div>

          {mode === "pin" ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Security PIN</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter PIN"
                  className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {!otpSent ? (
                <button
                  type="button"
                  disabled={submitting || mobile.length < 10}
                  onClick={handleRequestOtp}
                  className="w-full py-2.5 rounded-lg bg-[#00B884] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                >
                  Send OTP
                </button>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Enter OTP</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="6-digit OTP"
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                      setDevHint(null);
                      setError(null);
                    }}
                    className="text-xs font-semibold text-[#005A9C] hover:underline"
                  >
                    Change mobile or resend OTP
                  </button>
                </div>
              )}
            </div>
          )}

          {(mode === "pin" || otpSent) && (
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-[#005A9C] text-white text-sm font-semibold hover:bg-[#00487d] transition disabled:opacity-50"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
