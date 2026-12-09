"use client";

// Shared sidebar/shell for the Staff Applications admin pages
// (/panel/applications, /panel/applications/[id]), visually matching
// /panel/page.tsx's own sidebar (same classes, same groups) so these new
// pages read as part of the same dashboard rather than a bolted-on tool.
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Power,
  Megaphone,
  Server,
  Sparkles,
  Database,
  KeyRound,
  Home,
  MessageCircle,
  LogOut,
  ExternalLink,
  FileCheck2,
} from "lucide-react";
import { useSiteSettings } from "@/components/providers/SiteSettingsContext";
import { useToastNotification } from "@/components/landing/ToastContext";
import { reportStaffAuthExpired } from "@/lib/staff-session-client";

const SETTINGS_NAV_ITEMS = [
  { id: "maintenance", label: "Maintenance", icon: <Power className="w-4 h-4" /> },
  { id: "announcement", label: "Announcement", icon: <Megaphone className="w-4 h-4" /> },
  { id: "server-info", label: "Server info", icon: <Server className="w-4 h-4" /> },
  { id: "visual-fx", label: "Visual FX", icon: <Sparkles className="w-4 h-4" /> },
  { id: "data", label: "Data", icon: <Database className="w-4 h-4" /> },
  { id: "security", label: "Security", icon: <KeyRound className="w-4 h-4" /> },
];

export function PanelShell({ children }: { children: React.ReactNode }) {
  const { settings, adminPasscode, setAdminPasscode } = useSiteSettings();
  const { showToast } = useToastNotification();
  const pathname = usePathname();
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  useEffect(() => {
    if (!adminPasscode) return;
    let cancelled = false;
    fetch(`/api/apply/stats?season=${encodeURIComponent(settings.currentSeason)}`, {
      headers: { "x-staff-passcode": adminPasscode },
    })
      .then((res) => {
        if (res.status === 401) reportStaffAuthExpired();
        return res.ok ? res.json() : null;
      })
      .then((data) => {
        if (!cancelled && data) setPendingCount(data.pending ?? 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [adminPasscode, settings.currentSeason]);

  const handleLogout = () => {
    setAdminPasscode(null);
    if (typeof window !== "undefined") localStorage.removeItem("nexcore_panel_auth");
    showToast("Logged out", "Session ended successfully");
    router.push("/panel");
  };

  const onApplications = pathname?.startsWith("/panel/applications");

  return (
    <div className="pt-32 pb-16 relative bg-nx-page min-h-screen selection:bg-nx-brand/30 selection:text-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:grid lg:grid-cols-[220px_1fr] lg:gap-10">
        {/* Sidebar */}
        <aside className="hidden lg:flex flex-col h-[calc(100vh-8rem)] sticky top-32 pb-8">
          <div className="flex items-center gap-2.5 px-1 mb-8">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="NexCoreMC" width={36} height={36} className="w-9 h-9 object-contain shrink-0 drop-shadow-[0_0_10px_rgba(255,46,46,0.35)]" />
            <div className="min-w-0">
              <div className="text-white text-sm font-semibold truncate">NexCoreMC</div>
              <div className="text-zinc-500 text-[11px] truncate">Staff panel</div>
            </div>
          </div>

          <nav className="flex-1 space-y-6 text-sm overflow-y-auto">
            <div>
              <div className="px-2 text-[11px] font-medium text-zinc-600 uppercase tracking-wide mb-1.5">Overview</div>
              <div className="space-y-0.5">
                <Link
                  href="/panel"
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg transition-colors ${
                    !onApplications ? "bg-white/[0.06] text-white" : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <Home className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  href="/panel/applications"
                  className={`flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg transition-colors ${
                    onApplications ? "bg-white/[0.06] text-white" : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <FileCheck2 className="w-4 h-4" />
                    <span>Staff Applications</span>
                  </span>
                  {!!pendingCount && (
                    <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-nx-brand text-white text-[11px] font-semibold">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              </div>
            </div>

            <div>
              <div className="px-2 text-[11px] font-medium text-zinc-600 uppercase tracking-wide mb-1.5">Settings</div>
              <div className="space-y-0.5">
                {SETTINGS_NAV_ITEMS.map((item) => (
                  <Link
                    key={item.id}
                    href={`/panel#${item.id}`}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors"
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <div className="px-2 text-[11px] font-medium text-zinc-600 uppercase tracking-wide mb-1.5">Support</div>
              <div className="space-y-0.5">
                <a
                  href={settings.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Discord</span>
                </a>
              </div>
            </div>
          </nav>

          <div className="pt-4 mt-4 border-t border-white/[0.06]">
            <div className="flex items-center gap-2.5 px-2 py-2">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 bg-nx-brand/15 text-nx-brand-2">S</div>
              <div className="min-w-0">
                <div className="text-white text-xs font-medium truncate">Staff</div>
                <div className="text-zinc-500 text-[11px] truncate">Full access</div>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="ml-auto p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
            <Link href="/" className="flex items-center gap-1.5 px-2 py-2 text-[11px] text-zinc-600 hover:text-zinc-300 transition-colors">
              <ExternalLink className="w-3 h-3" />
              <span>View live site</span>
            </Link>
          </div>
        </aside>

        {/* Content */}
        <div className="min-w-0">
          <div className="flex lg:hidden items-center justify-between mb-6 pb-4 border-b border-white/[0.06]">
            <div className="flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="NexCoreMC" width={32} height={32} className="w-8 h-8 object-contain shrink-0 drop-shadow-[0_0_10px_rgba(255,46,46,0.35)]" />
              <span className="text-white text-sm font-semibold">Staff panel</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={onApplications ? "/panel" : "/panel/applications"}
                className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 text-xs transition-colors"
              >
                {onApplications ? "Dashboard" : "Applications"}
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 text-xs transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
