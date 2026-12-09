import type { Metadata } from "next";
import "./globals.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { ToastProvider } from "@/components/landing/ToastContext";
import { IntroLoader } from "@/components/landing/IntroLoader";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

export const metadata: Metadata = {
  title: "NexCoreMC - India's Premier Minecraft Network | Survival SMP, Bedwars & Practice",
  description:
    "Join India's dedicated Minecraft network (nexcoremc.in). Experience low-latency Mumbai hosting, Survival SMP, Bedwars, Practice PvP, and custom gamemodes.",
  authors: [{ name: "NexCoreMC Network" }],
  icons: {
    icon: "/logo.png",
  },
};

import { SiteSettingsProvider } from "@/components/providers/SiteSettingsContext";
import { SiteOverlay } from "@/components/landing/SiteOverlay";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark antialiased" suppressHydrationWarning>
      <head>
        {/* Before first paint: re-apply the saved theme (ThemeToggle) and skip
            the intro if it already played this session (IntroLoader). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var r=document.documentElement;if(localStorage.getItem("nexcore_theme")==="light"){r.dataset.theme="light";r.classList.remove("dark")}if(sessionStorage.getItem("nx_intro_seen")==="1"){r.classList.add("nx-intro-skip")}}catch(e){}`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-nx-page text-nx-ink selection:bg-nx-brand/30 selection:text-white flex flex-col font-sans">
        <IntroLoader />
        <SmoothScrollProvider>
          <TooltipProvider delay={150}>
            <ToastProvider>
              <SiteSettingsProvider>
                <SiteOverlay />
                <Navbar />
                <div className="flex-1 flex flex-col">
                  {children}
                </div>
                <Footer />
              </SiteSettingsProvider>
            </ToastProvider>
          </TooltipProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
