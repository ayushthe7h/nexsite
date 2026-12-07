"use client";

// Auth gate shared by the Staff Applications admin pages
// (/panel/applications, /panel/applications/[id]). Deliberately mirrors
// the sign-in card in src/app/panel/page.tsx exactly (same markup, same
// /api/panel/login call, same localStorage keys) rather than refactoring
// that already-working page to share this component - lower risk of
// regressing the existing panel login flow for the sake of DRY-ness.
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Lock, AlertTriangle } from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";
import { useToastNotification } from "@/components/landing/ToastContext";
import confetti from "canvas-confetti";
import { STAFF_AUTH_EXPIRED_EVENT } from "@/lib/staff-session-client";

export function StaffGate({ children }: { children: React.ReactNode }) {
  const { setAdminPasscode } = useSiteSettings();
  const { showToast } = useToastNotification();

  const [checked, setChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsAuthenticated(
        localStorage.getItem("nexcore_panel_auth") === "true" && Boolean(localStorage.getItem("nexcore_panel_passcode"))
      );
    }
    setChecked(true);
  }, []);

  // A staff API call was rejected - the saved passcode is out of date.
  useEffect(() => {
    const onExpired = () => {
      setIsAuthenticated(false);
      setAdminPasscode(null);
      try {
        localStorage.removeItem("nexcore_panel_auth");
      } catch {
        // Ignore
      }
      setAuthError("Your saved staff passcode no longer works (it may have been changed). Sign in again with the current one.");
    };
    window.addEventListener(STAFF_AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(STAFF_AUTH_EXPIRED_EVENT, onExpired);
  }, [setAdminPasscode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = passcode.toLowerCase();
    setLoginLoading(true);
    setAuthError("");
    try {
      const res = await fetch("/api/panel/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode: normalized }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setIsAuthenticated(true);
        setAdminPasscode(normalized);
        localStorage.setItem("nexcore_panel_auth", "true");
        showToast("Access granted", "Authenticated to the NexCoreMC admin panel");
        confetti({ particleCount: 30, spread: 60, origin: { y: 0.2 } });
      } else {
        setAuthError(data.error || "Invalid staff passcode.");
      }
    } catch {
      setAuthError("Couldn't reach the server — check your connection and try again.");
    } finally {
      setLoginLoading(false);
    }
  };

  // Avoid a flash of the login card before the localStorage check resolves.
  if (!checked) return null;

  if (!isAuthenticated) {
    return (
      <div className="pt-32 pb-24 px-4 sm:px-6 relative min-h-[85vh] flex items-center justify-center bg-nx-page">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm p-8 rounded-2xl bg-nx-panel border border-white/10 relative overflow-hidden text-center"
        >
          <div className="absolute top-0 right-0 w-56 h-56 bg-nx-brand/10 blur-[90px] rounded-full pointer-events-none" />

          <div className="w-11 h-11 rounded-xl bg-nx-brand/10 border border-nx-brand/25 flex items-center justify-center mx-auto mb-5 text-nx-brand-2">
            <Lock className="w-5 h-5" />
          </div>

          <h1 className="text-white text-lg font-semibold mb-1.5">Staff sign in</h1>
          <p className="text-zinc-500 text-sm mb-6 leading-relaxed">Enter the staff passcode to manage staff applications.</p>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2 text-left">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              placeholder="Staff passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-nx-brand/60 transition-colors"
              autoFocus
            />

            <motion.button
              whileHover={{ scale: loginLoading ? 1 : 1.01 }}
              whileTap={{ scale: loginLoading ? 1 : 0.98 }}
              type="submit"
              disabled={loginLoading}
              className="w-full py-3 rounded-xl bg-nx-brand hover:bg-nx-brand-2 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              {loginLoading ? "Signing in..." : "Sign in"}
            </motion.button>
          </form>
        </motion.div>
      </div>
    );
  }

  return <>{children}</>;
}
