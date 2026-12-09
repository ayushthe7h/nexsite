"use client";

import React, { useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { Bot, Loader2, Lock, AlertTriangle, ArrowRight } from "lucide-react";
import { login, setToken } from "./api";

export function LoginScreen({ onUnlocked, notice }: { onUnlocked: () => void; notice?: string | null }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const shake = useAnimationControls();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const pw = password.trim();
    if (!pw || loading) return;
    setLoading(true);
    setError("");
    try {
      const { token, expiresAt } = await login(pw);
      if (!token) throw new Error("Something went wrong, try again.");
      setToken(token, expiresAt);
      setPassword("");
      onUnlocked();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Incorrect password");
      shake.start({ x: [0, -10, 10, -7, 7, -3, 3, 0], transition: { duration: 0.45 } });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-32">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="nb-glow-border relative w-full max-w-sm rounded-[22px] p-[1.5px]"
      >
        <div className="relative rounded-[21px] bg-[#1A1B1E] px-7 pt-9 pb-8 text-center overflow-hidden">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-48 rounded-full bg-[#00D2FF]/15 blur-[70px] pointer-events-none" />

          <motion.div
            initial={{ rotate: -8, scale: 0.8, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
            className="relative w-16 h-16 mx-auto mb-5 rounded-2xl flex items-center justify-center text-[#00D2FF] bg-[#00D2FF]/10 border border-[#00D2FF]/30"
            style={{ boxShadow: "0 0 40px rgba(0,210,255,0.35), inset 0 0 20px rgba(0,210,255,0.12)" }}
          >
            <Bot className="w-8 h-8" />
          </motion.div>

          <h1 className="relative text-white text-2xl font-bold font-['Chakra_Petch'] tracking-wide">NexBot Control</h1>
          <p className="relative text-zinc-500 text-sm mt-1.5 mb-7">Staff only. Enter the dashboard password to unlock.</p>

          {notice && !error && (
            <div className="relative mb-4 p-2.5 rounded-xl bg-[#FFAA00]/10 border border-[#FFAA00]/25 text-[#FFC34D] text-xs">{notice}</div>
          )}

          <form onSubmit={submit} className="relative space-y-3 text-left">
            <motion.div animate={shake}>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="password"
                  autoFocus
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="Password"
                  aria-invalid={!!error}
                  aria-describedby={error ? "nb-login-error" : undefined}
                  className={`w-full pl-10 pr-4 py-3 rounded-xl bg-[#111214] border text-white text-sm placeholder-zinc-600 outline-none transition-[border-color,box-shadow] ${
                    error ? "border-[#FF4444]/70 shadow-[0_0_0_3px_rgba(255,68,68,0.15)]" : "border-white/10 focus:border-[#00D2FF]/70 focus:shadow-[0_0_0_3px_rgba(0,210,255,0.15)]"
                  }`}
                />
              </div>
            </motion.div>
            {error && (
              <p id="nb-login-error" role="alert" className="flex items-start gap-1.5 text-[#FF7A7A] text-xs">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={loading || !password.trim()}
              className="group relative w-full py-3 rounded-xl bg-[#00D2FF] text-[#06222B] text-sm font-bold flex items-center justify-center gap-2 overflow-hidden transition-shadow cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_24px_rgba(0,210,255,0.35)] hover:shadow-[0_0_36px_rgba(0,210,255,0.6)]"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              <span className="relative">{loading ? "Unlocking…" : "Unlock"}</span>
              {!loading && <ArrowRight className="relative w-4 h-4 transition-transform group-hover:translate-x-0.5" />}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
