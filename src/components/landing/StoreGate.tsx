"use client";

// Shows the store's content only while the "Store page" toggle in /panel is
// on. When it's off, renders a closed card instead (same look as the
// closed state on /apply). Checkout is also blocked server-side in
// /api/tebex/checkout, so this is a UX layer, not the only guard.
import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Lock, MessageCircle } from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";

export function StoreGate({ children }: { children: React.ReactNode }) {
  const { settings } = useSiteSettings();

  if (settings.storeOpen) return <>{children}</>;

  return (
    <div className="pt-32 pb-24 px-4 sm:px-6 relative min-h-[85vh] flex items-center justify-center bg-[#09090b]">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md p-8 rounded-2xl bg-[#111114] border border-white/10 relative overflow-hidden text-center"
      >
        <div className="absolute top-0 right-0 w-56 h-56 bg-[#ff2e2e]/10 blur-[90px] rounded-full pointer-events-none" />

        <div className="w-14 h-14 rounded-2xl bg-[#ff2e2e]/10 border border-[#ff2e2e]/25 flex items-center justify-center mx-auto mb-5 text-[#ff4545]">
          <Lock className="w-6 h-6" />
        </div>

        <h1 className="text-white text-xl font-semibold mb-2">The store is closed</h1>
        <p className="text-zinc-400 text-sm leading-relaxed mb-6">{settings.storeClosedMessage}</p>

        <div className="flex flex-col gap-2.5">
          <a
            href={settings.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 rounded-xl bg-[#5865f2] hover:bg-[#4752c4] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Join the Discord
          </a>
          <Link
            href="/"
            className="w-full py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-sm font-medium transition-colors"
          >
            Back to homepage
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
