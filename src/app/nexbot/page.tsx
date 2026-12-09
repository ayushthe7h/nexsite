"use client";

// NexBot control panel: password screen -> dashboard for the NexcoreMC
// Discord bot's settings and analytics. All data comes from the bot's own
// REST API through this site's relay (see components/nexbot/api.ts).
import React, { useEffect, useState } from "react";
import { getToken, SESSION_EXPIRED_EVENT } from "@/components/nexbot/api";
import { LoginScreen } from "@/components/nexbot/LoginScreen";
import { Dashboard } from "@/components/nexbot/Dashboard";
import { useToastNotification } from "@/components/landing/ToastContext";

export default function NexBotPage() {
  const { showToast } = useToastNotification();
  const [state, setState] = useState<"checking" | "locked" | "unlocked">("checking");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setState(getToken() ? "unlocked" : "locked");
    const onExpired = () => {
      setNotice("Session expired, please log in again.");
      setState("locked");
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  return (
    <div className="nexbot-scope relative min-h-screen bg-[#16171A] overflow-hidden">
      {/* Ambient backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-[#00D2FF]/[0.07] blur-[140px]" />
        <div className="absolute top-1/3 -right-40 w-[460px] h-[460px] rounded-full bg-[#5865F2]/[0.08] blur-[140px]" />
        <div className="absolute inset-0 nb-grid" />
      </div>
      <div className="relative">
        {state === "locked" && (
          <LoginScreen
            notice={notice}
            onUnlocked={() => {
              setNotice(null);
              setState("unlocked");
            }}
          />
        )}
        {state === "unlocked" && (
          <Dashboard
            onLogout={() => {
              setNotice(null);
              setState("locked");
            }}
            toast={(title, msg) => showToast(title, msg)}
          />
        )}
      </div>
    </div>
  );
}
