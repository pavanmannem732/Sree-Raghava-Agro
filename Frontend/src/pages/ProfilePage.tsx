import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, CheckCircle2, KeyRound, Loader2, Lock, LogOut, User } from "lucide-react";
import { apiRequest } from "../api/client";
import { useAuth } from "../context/AuthContext";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

export function ProfilePage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    business_name: "",
    village: "",
    mandal: "",
    district: "",
    gst_number: "",
  });
  const [pinForm, setPinForm] = useState({ current_pin: "", new_pin: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [pinErr, setPinErr] = useState<string | null>(null);

  useEffect(() => {
    refreshUser().catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setForm({
        full_name: user.full_name || "",
        business_name: user.dealer_name || "",
        village: user.village || "",
        mandal: user.mandal || "",
        district: user.district || "",
        gst_number: user.gst_number || "",
      });
    }
  }, [user]);

  if (!user) return null;

  const isDealerOwner = user.role === "dealer_owner";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);
    try {
      await apiRequest("/api/v1/auth/me", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      await refreshUser();
      setProfileMsg("Profile updated successfully.");
    } catch (err: any) {
      setProfileErr(err.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    setPinErr(null);
    setSavingPin(true);
    try {
      await apiRequest("/api/v1/auth/change-pin", {
        method: "POST",
        body: JSON.stringify(pinForm),
      });
      setPinForm({ current_pin: "", new_pin: "" });
      setPinMsg("Security PIN updated successfully.");
    } catch (err: any) {
      setPinErr(err.message || "Failed to update PIN");
    } finally {
      setSavingPin(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Profile Hero Banner */}
      <div className="bg-gradient-to-r from-[#005A9C] to-[#00897B] rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur border border-white/30 flex items-center justify-center text-xl font-bold tracking-wide shrink-0">
            {getInitials(user.full_name)}
          </div>
          <div>
            <h1 className="text-xl font-bold leading-tight">{user.full_name}</h1>
            <p className="text-xs text-sky-100 mt-0.5">
              {user.dealer_name || "Sri Raghava Biotech — Head Office"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/20 capitalize">
                {user.role.replace("_", " ")}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-black/20">
                <Lock className="w-3 h-3" />
                {user.mobile}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold border border-white/25 transition self-start sm:self-center"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Edit Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="w-4 h-4 text-[#005A9C]" />
            <h2 className="text-sm font-bold text-slate-900">Account &amp; Business Details</h2>
          </div>

          {profileMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {profileErr}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number (Locked)
              </label>
              <div className="relative">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                <input
                  disabled
                  value={user.mobile}
                  className="w-full pl-8 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-100 text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {isDealerOwner && (
            <div className="pt-2 space-y-4 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#005A9C]">
                <Building2 className="w-3.5 h-3.5" />
                Dealership Information
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Business / Shop Name *
                  </label>
                  <input
                    required
                    value={form.business_name}
                    onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Village / Town</label>
                  <input
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mandal</label>
                  <input
                    value={form.mandal}
                    onChange={(e) => setForm({ ...form, mandal: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                  <input
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">GST Number</label>
                  <input
                    value={form.gst_number}
                    onChange={(e) => setForm({ ...form, gst_number: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#005A9C] text-white text-xs font-semibold hover:bg-[#00487d] transition disabled:opacity-60"
            >
              {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {savingProfile ? "Saving..." : "Save Profile Changes"}
            </button>
          </div>
        </form>

        {/* Change Security PIN Card */}
        <form
          onSubmit={handleChangePin}
          className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 self-start"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <KeyRound className="w-4 h-4 text-[#00B884]" />
            <h2 className="text-sm font-bold text-slate-900">Change Security PIN</h2>
          </div>

          {pinMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {pinMsg}
            </div>
          )}
          {pinErr && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {pinErr}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current PIN *</label>
            <input
              type="password"
              required
              minLength={4}
              maxLength={12}
              value={pinForm.current_pin}
              onChange={(e) => setPinForm({ ...pinForm, current_pin: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New PIN *</label>
            <input
              type="password"
              required
              minLength={4}
              maxLength={12}
              value={pinForm.new_pin}
              onChange={(e) => setPinForm({ ...pinForm, new_pin: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#005A9C]"
            />
          </div>

          <button
            type="submit"
            disabled={savingPin}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00B884] text-white text-xs font-semibold hover:opacity-95 transition disabled:opacity-60"
          >
            {savingPin && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {savingPin ? "Updating PIN..." : "Update PIN"}
          </button>
        </form>
      </div>
    </div>
  );
}
