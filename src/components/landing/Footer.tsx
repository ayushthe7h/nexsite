"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Copy, Check, ShieldCheck, Bot } from "lucide-react";
import { useToastNotification } from "./ToastContext";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";

export function Footer() {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToastNotification();
  const { settings } = useSiteSettings();

  const handleCopy = () => {
    navigator.clipboard.writeText("nexcoremc.in");
    setCopied(true);
    showToast("Server IP copied", "nexcoremc.in (Port: 25565 Java / 25567 Bedrock)");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <footer className="bg-nx-page border-t border-white/[0.08] pt-20 pb-12 relative z-10 text-zinc-400 text-sm">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-16 border-b border-white/10">
          {/* Col 1: Brand info */}
          <div className="lg:col-span-2 flex flex-col items-start">
            <Link href="/" className="flex items-center gap-3 mb-4 group">
              <div className="w-10 h-10 flex items-center justify-center shrink-0">
                <Image
                  src="/logo.png"
                  alt="NexCore MC"
                  width={40}
                  height={40}
                  className="w-10 h-10 object-contain drop-shadow-[0_0_10px_rgba(255,46,46,0.5)] group-hover:scale-105 transition-transform"
                />
              </div>
              <span className="font-['Chakra_Petch'] text-2xl font-bold tracking-tight text-white leading-none">
                NEXCORE<span className="text-nx-brand">MC</span>
              </span>
            </Link>

            <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed max-w-sm mb-6">
              India&apos;s premier dedicated Minecraft multiplayer network. Low-latency Mumbai hosting, active competitive tournaments, and custom survival realms.
            </p>

            <div className="rounded-2xl bg-nx-panel/90 border border-white/[0.08] p-3.5 flex items-center justify-between gap-4 w-full max-w-xs">
              <div className="flex flex-col">
                <span className="text-[11px] text-zinc-500 mb-1">
                  Server address
                </span>
                <span className="font-mono text-sm font-bold text-white">
                  nexcoremc.in
                </span>
              </div>
              <button
                onClick={handleCopy}
                className="p-2 rounded-full bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white cursor-pointer transition-colors"
                title="Copy server address"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Col 2: Navigation */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold text-white mb-1">
              Navigation
            </h4>
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link href="/features" className="hover:text-white transition-colors">
              Network features
            </Link>
            <Link href="/store" className="hover:text-white transition-colors flex items-center gap-1.5">
              <span>Store & ranks</span>
              {!settings.storeOpen && (
                <span className="rounded-full text-[10px] font-medium px-1.5 py-0.5 bg-nx-brand/15 text-nx-brand-2">Closed</span>
              )}
            </Link>
            <Link href="/about" className="hover:text-white transition-colors">
              About us
            </Link>
            <Link href="/apply" className="hover:text-white transition-colors flex items-center gap-1.5">
              <span>Apply for staff</span>
              {!settings.staffApplicationsOpen && (
                <span className="rounded-full text-[10px] font-medium px-1.5 py-0.5 bg-nx-brand/15 text-nx-brand-2">Closed</span>
              )}
            </Link>
          </div>

          {/* Col 3: Legal */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold text-white mb-1">
              Legal & rules
            </h4>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms & conditions
            </Link>
          </div>

          {/* Col 4: Community */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold text-white mb-1">
              Community
            </h4>
            <div className="flex items-center gap-2.5">
              <a
                href={settings.discordUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="NexCoreMC Discord server"
                title="Discord"
                className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/[0.04] border border-white/10 text-zinc-400 hover:text-white hover:bg-[#5865f2] hover:border-[#5865f2] hover:[--color-white:#fff] transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-[18px] h-[18px]" aria-hidden="true">
                  <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.927 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/nexcoremc.in"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="NexCoreMC on Instagram"
                title="Instagram"
                className="nx-insta w-10 h-10 rounded-xl flex items-center justify-center bg-white/[0.04] border border-white/10 text-zinc-400 hover:text-white hover:border-transparent hover:[--color-white:#fff] transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="relative w-[18px] h-[18px]" aria-hidden="true">
                  <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.6" cy="6.4" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Disclaimer */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
            <span>&copy; 2026 NexCoreMC Network. All rights reserved.</span>
            <Link
              href="/panel"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white hover:border-nx-brand/40 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Are you staff?</span>
            </Link>
            <Link
              href="/nexbot"
              className="nb-portal group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#00D2FF]/25 bg-[#00D2FF]/[0.06] text-[#4FD8F5] hover:text-white hover:border-[#00D2FF]/60 hover:shadow-[0_0_18px_rgba(0,210,255,0.35)] transition-all"
            >
              <Bot className="w-3.5 h-3.5 transition-transform group-hover:-rotate-12" />
              <span>Wanna Access nexBot?</span>
            </Link>
          </div>
          <div className="text-center md:text-right max-w-md text-[11px] leading-relaxed font-mono">
            Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
          </div>
        </div>
      </div>
    </footer>
  );
}
