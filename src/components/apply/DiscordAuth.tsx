"use client";

// Client side of "Login with Discord" for /apply and /apply/my: who's
// signed in, the login card shown to signed-out visitors, and the small
// account bar shown once signed in. The session itself lives in an
// httpOnly cookie (see src/lib/discord-auth.ts); this only reads
// /api/auth/me.
import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, FileText, LogOut } from "lucide-react";

export interface DiscordUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
}

export function useDiscordUser() {
  const [state, setState] = useState<{ loading: boolean; configured: boolean; user: DiscordUser | null }>({
    loading: true,
    configured: false,
    user: null,
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setState({ loading: false, configured: Boolean(data.configured), user: data.user ?? null });
      })
      .catch(() => {
        if (!cancelled) setState({ loading: false, configured: false, user: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setState((s) => ({ ...s, user: null }));
  }, []);

  return { ...state, logout };
}

const LOGIN_ERRORS: Record<string, string> = {
  cancelled: "Login was cancelled. Click the button again when you're ready.",
  expired: "That login link expired. Please try again.",
  discord: "Discord didn't respond properly. Please try again in a moment.",
  not_configured: "Discord login isn't set up on the site yet. Please try again later.",
};

function DiscordIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.927 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export function DiscordLoginCard({ next, title, message }: { next: string; title: string; message: string }) {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("login_error");
    if (code) setError(LOGIN_ERRORS[code] ?? LOGIN_ERRORS.discord);
  }, []);

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 relative min-h-[85vh] flex items-center justify-center bg-nx-page">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md p-8 rounded-2xl bg-nx-panel border border-white/10 relative overflow-hidden text-center"
      >
        <div className="absolute top-0 right-0 w-56 h-56 bg-[#5865f2]/15 blur-[90px] rounded-full pointer-events-none" />

        <div className="relative w-14 h-14 rounded-2xl bg-[#5865f2]/15 border border-[#5865f2]/30 flex items-center justify-center mx-auto mb-5 text-[#5865f2]">
          <DiscordIcon className="w-7 h-7" />
        </div>

        <h1 className="relative text-white text-xl font-semibold mb-2">{title}</h1>
        <p className="relative text-zinc-400 text-sm leading-relaxed mb-6">{message}</p>

        {error && (
          <div className="relative mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2 text-left">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <a
          href={`/api/auth/discord/login?next=${encodeURIComponent(next)}`}
          className="relative w-full py-3 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <DiscordIcon className="w-4 h-4" />
          Login with Discord
        </a>
        <p className="relative text-[11px] text-zinc-500 mt-4">
          We only see your Discord username and avatar — never your email, servers or messages.
        </p>
      </motion.div>
    </div>
  );
}

export function AccountBar({ user, onLogout, showMyApplications = true }: { user: DiscordUser; onLogout: () => void; showMyApplications?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
      <div className="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-white/[0.04] border border-white/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={user.avatarUrl} alt="" width={24} height={24} className="w-6 h-6 rounded-full" />
        <span className="text-xs text-zinc-300">
          Signed in as <span className="text-white font-medium">{user.displayName}</span>
        </span>
      </div>
      {showMyApplications && (
        <Link
          href="/apply/my"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs text-zinc-300 hover:text-white transition-colors"
        >
          <FileText className="w-3.5 h-3.5" />
          My applications
        </Link>
      )}
      <button
        type="button"
        onClick={onLogout}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
      >
        <LogOut className="w-3.5 h-3.5" />
        Log out
      </button>
    </div>
  );
}
