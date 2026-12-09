import React from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { Crown, ShieldCheck, Sparkles, Trophy, Users, Rocket } from "lucide-react";
import { StaffCard } from "@/components/staff/StaffCard";
import { PixelHills, PixelStars, Petals, SakuraTree, Torii } from "@/components/about/PixelScene";
import { CountUp, JoinButtons, ThenNowSlider, Timeline, type Milestone } from "@/components/about/AboutInteractive";

export const metadata: Metadata = {
  title: "About NexCoreMC — Our Story & Team | Minecraft Network",
  description:
    "How NexCoreMC went from an idea on 1 January 2026 to a launch on 1 September, a 1,100+ member Discord and one of the top-ranked servers on minecraft-mp.com — plus the team behind it.",
};

const JOURNEY: Milestone[] = [
  {
    when: "1 January 2026",
    title: "The idea",
    text: "It started as an idea: a survival server we'd actually want to play on ourselves, built properly instead of thrown together.",
  },
  {
    when: "March – June 2026",
    title: "Building it",
    text: "Four months of work on custom plugins, the world, spawn and everything in between — testing it all ourselves until it felt right.",
  },
  {
    when: "July – August 2026",
    title: "A breather, then the final push",
    text: "We took a two-month break to recharge, came back with fresh eyes and finished everything off in August.",
  },
  {
    when: "1 September 2026",
    title: "Launch day",
    text: "NexCoreMC opened its doors. In those first days we had 42 players online together — and they kept coming back.",
    highlight: true,
  },
  {
    when: "Today",
    title: "Top of minecraft-mp",
    text: "NexCoreMC ranks at the top of minecraft-mp.com, with 1,100+ members on our Discord and 135+ players online at our peak.",
    highlight: true,
  },
];

const LEADERSHIP = [
  { username: "AkashXD", role: "Founder", accent: "gold" as const },
  { username: "NotAyush_XD", role: "Owner", accent: "red" as const },
  { username: "DevilMindV", role: "Co-Owner", accent: "pink" as const },
];

const STAFF = [
  { username: "Harsuu", role: "Server Manager", accent: "blue" as const },
  { username: "Tishanop", role: "Sr. Admin", accent: "emerald" as const },
  { username: "MentalDaaku", role: "Sr. Developer", accent: "violet" as const },
];

export default function AboutPage() {
  return (
    <main className="relative z-10 w-full">
      {/* ------------------------------------------------------------------
          Banner: night sky, the logo planet rising over pixel hills
      ------------------------------------------------------------------- */}
      <section className="relative overflow-hidden min-h-[600px] sm:min-h-[640px] flex items-center pt-32 pb-40 px-4 sm:px-6 [--color-white:#fff] [--color-zinc-300:#d4d4d8] [--color-zinc-400:#a1a1aa]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,#3b0d14_0%,#14070b_45%,#09090b_80%)]" aria-hidden="true" />
        <PixelStars />
        <Petals count={18} />
        <div className="absolute right-[-8%] sm:right-[4%] top-1/2 -translate-y-[58%] w-[420px] h-[420px] sm:w-[520px] sm:h-[520px] rounded-full bg-nx-brand/25 blur-[110px] pointer-events-none" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 h-[220px]" aria-hidden="true">
          <PixelHills />
          <svg viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full">
            <SakuraTree x={120} y={150} seed={4} />
            <SakuraTree x={340} y={162} scale={0.8} seed={9} />
            <Torii x={980} y={170} scale={0.9} />
            <SakuraTree x={1250} y={150} seed={12} />
            <SakuraTree x={1360} y={166} scale={0.75} seed={2} />
          </svg>
        </div>

        <div className="relative max-w-6xl mx-auto w-full grid md:grid-cols-[1.15fr_1fr] gap-10 items-center">
          <div>
            <p className="text-pink-300 text-sm font-medium mb-4">Our story</p>
            <h1 className="font-['Chakra_Petch'] text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.05] tracking-tight mb-5">
              One idea in January.
              <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#ff4545] via-[#ff6b8a] to-[#f9a8d4]">The top server by December.</span>
            </h1>
            <p className="text-zinc-300 text-base sm:text-lg leading-relaxed max-w-xl">
              NexCoreMC was built by a few friends who wanted a survival server worth playing. We launched on 1 September 2026 — today we rank at the top of minecraft-mp.com, with 1,100+ members in our Discord community.
            </p>
          </div>
          <div className="relative flex justify-center md:justify-end">
            <Image src="/logo.png" alt="NexCoreMC logo" width={420} height={340} priority className="nx-float w-[260px] sm:w-[360px] lg:w-[420px] h-auto drop-shadow-[0_20px_60px_rgba(255,46,46,0.45)]" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Numbers
      ------------------------------------------------------------------- */}
      <section className="relative px-4 sm:px-6 -mt-16 mb-24">
        <div className="max-w-6xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Stat icon={<Rocket className="w-4 h-4" />} label="Launched" value={<>1 Sep</>} sub="2026" />
          <Stat icon={<Users className="w-4 h-4" />} label="Online at launch → now" value={<><CountUp to={42} /> → <CountUp to={135} suffix="+" /></>} sub="players at the same time" />
          <Stat icon={<Sparkles className="w-4 h-4" />} label="Discord community" value={<CountUp to={1100} suffix="+" />} sub="members and growing" />
          <Stat icon={<Trophy className="w-4 h-4" />} label="minecraft-mp.com" value={<>Top</>} sub="ranked server" />
        </div>
      </section>

      {/* ------------------------------------------------------------------
          The beginning, then the journey timeline
      ------------------------------------------------------------------- */}
      <section className="px-4 sm:px-6 mb-24">
        <div className="max-w-6xl mx-auto grid md:grid-cols-[0.75fr_1.25fr] gap-6 md:gap-14 items-start">
          <h2 className="font-['Chakra_Petch'] text-3xl sm:text-4xl font-bold text-white">The beginning</h2>
          <div className="space-y-4 text-zinc-400 leading-relaxed text-[15px] sm:text-base">
            <p>
              The idea came on <span className="text-white font-medium">1 January 2026</span>. We didn&apos;t want another copy-paste server — we wanted one we&apos;d play on ourselves every day.
            </p>
            <p>
              From <span className="text-white font-medium">March to June</span> we built it: custom plugins, the world and spawn. After a two-month break we came back and finished everything in August.
            </p>
            <p>
              On <span className="text-white font-medium">1 September 2026</span> we opened the gates. Players showed up, stayed, and brought their friends — and that&apos;s still the whole plan.
            </p>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 mb-28">
        <div className="max-w-4xl mx-auto">
          <h2 className="font-['Chakra_Petch'] text-3xl sm:text-4xl font-bold text-white text-center mb-12">Our journey</h2>
          <Timeline items={JOURNEY} />
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Then vs now
      ------------------------------------------------------------------- */}
      <section className="px-4 sm:px-6 mb-28">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="font-['Chakra_Petch'] text-3xl sm:text-4xl font-bold text-white mb-3">From then to now</h2>
            <p className="text-zinc-400 max-w-xl mx-auto">The in-game player list during launch week, and the same list today.</p>
          </div>
          <ThenNowSlider
            before="/assets/about/launch.webp"
            after="/assets/about/now.webp"
            beforeLabel="Launch week · Sep 2026"
            beforeStat="42 online"
            afterLabel="Today · Dec 2026"
            afterStat="135+ online"
          />
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Team (moved here from the old /staff page)
      ------------------------------------------------------------------- */}
      <section id="team" className="px-4 sm:px-6 mb-28 scroll-mt-32">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="rounded-full inline-flex items-center gap-2 px-3.5 py-2 bg-nx-brand/10 border border-nx-brand/20 text-nx-brand-2 text-sm font-medium mb-5">
              <Crown className="w-3.5 h-3.5" />
              <span>Leadership</span>
            </div>
            <h2 className="font-['Chakra_Petch'] text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">Meet the team</h2>
            <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">The people who built NexCoreMC and keep it running every day. Drag any card to spin the model around.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-16">
            {LEADERSHIP.map((p) => (
              <StaffCard key={p.username} username={p.username} role={p.role} accent={p.accent} size="large" />
            ))}
          </div>

          <div className="text-center mb-8">
            <div className="rounded-full inline-flex items-center gap-2 px-3.5 py-2 bg-white/[0.05] border border-white/10 text-zinc-300 text-sm font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Server staff</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {STAFF.map((p) => (
              <StaffCard key={p.username} username={p.username} role={p.role} accent={p.accent} size="compact" />
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          Join banner
      ------------------------------------------------------------------- */}
      <section className="px-4 sm:px-6 mb-24">
        <div className="relative max-w-6xl mx-auto rounded-3xl overflow-hidden border border-nx-brand/25 [--color-white:#fff] [--color-zinc-300:#d4d4d8]">
          <div className="absolute inset-0 bg-[linear-gradient(160deg,#2a0a10_0%,#12070a_55%,#0b0608_100%)]" aria-hidden="true" />
          <PixelStars height={360} count={40} seed={21} />
          <Petals count={10} seed={8} />
          <div className="absolute inset-x-0 bottom-0 h-[170px]" aria-hidden="true">
            <PixelHills height={170} seed={31} layers={2} />
            <svg viewBox="0 0 1440 170" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full">
              <Torii x={140} y={126} scale={0.8} />
              <SakuraTree x={1180} y={120} seed={6} />
              <SakuraTree x={1300} y={130} scale={0.8} seed={14} />
            </svg>
          </div>
          <div className="relative text-center px-6 pt-16 pb-44 sm:pb-48">
            <h2 className="font-['Chakra_Petch'] text-3xl sm:text-5xl font-bold text-white tracking-tight mb-4">Become part of the NexCore family</h2>
            <p className="text-zinc-300 max-w-xl mx-auto mb-8">Java or Bedrock, solo or with friends — there&apos;s a spot for you. Hop on and say hi.</p>
            <JoinButtons />
          </div>
        </div>
      </section>
    </main>
  );
}

function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub: string }) {
  return (
    <div className="rounded-2xl bg-nx-panel/95 border border-white/[0.08] p-5 backdrop-blur">
      <div className="flex items-center gap-2 text-zinc-400 text-xs mb-2">
        <span className="text-nx-brand-2">{icon}</span>
        {label}
      </div>
      <div className="font-['Chakra_Petch'] text-2xl sm:text-3xl font-bold text-white">{value}</div>
      <div className="text-zinc-500 text-xs mt-1">{sub}</div>
    </div>
  );
}
