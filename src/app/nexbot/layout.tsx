import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "NexBot Control — NexCoreMC",
  robots: { index: false, follow: false },
};

export default function NexBotLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
