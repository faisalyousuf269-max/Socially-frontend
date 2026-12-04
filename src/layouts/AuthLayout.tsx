import { Outlet } from 'react-router-dom';
import { motion } from 'motion/react';
import { Logo } from '@/components/ui/Logo';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { Sparkles, Users, ShieldCheck } from 'lucide-react';

const features = [
  { icon: Sparkles, text: 'A feed designed around the moments you choose to share.' },
  { icon: Users, text: 'Real people, real conversations, no noise.' },
  { icon: ShieldCheck, text: 'Private by design with meaningful controls.' },
];

export function AuthLayout() {
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_0.95fr]">
      <section className="mesh-panel relative hidden overflow-hidden border-r border-line p-12 lg:flex lg:flex-col xl:p-16">
        <div className="relative z-10">
          <Logo to="/" inverted />
        </div>

        <div className="relative z-10 my-auto max-w-lg">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/[0.08] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-bright backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              A social space with intention
            </span>
            <h1 className="mt-7 font-display text-5xl leading-[1.02] tracking-tight text-[#f5f0e7] xl:text-6xl">
              Share with intent.
              <br />
              <span className="bg-gradient-to-r from-[#f2ddb3] via-[#d6b77a] to-[#b28b4e] bg-clip-text text-transparent">
                Keep what matters.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/70">
              SOCIALY is a calm, considered home for your photos, ideas and the people who make
              your world feel bigger.
            </p>
          </motion.div>

          <div className="mt-10 space-y-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.text}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.18 + index * 0.08, duration: 0.4 }}
                  className="flex items-center gap-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand/20 bg-brand/[0.08] text-brand-bright backdrop-blur">
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                  </span>
                  <p className="text-[13px] font-medium text-white/75">{feature.text}</p>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
          <span>Original social platform</span>
          <span>Socialy © {new Date().getFullYear()}</span>
        </div>

        <div className="pointer-events-none absolute -right-32 top-16 h-96 w-96 rounded-full border border-brand/15" />
        <div className="pointer-events-none absolute -right-20 top-28 h-72 w-72 rounded-full border border-brand/10" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 h-[30rem] w-[30rem] rounded-full bg-brand/15 blur-3xl" />
        <div className="pointer-events-none absolute right-12 top-1/3 h-24 w-24 animate-float rounded-3xl border border-brand/20 bg-brand/[0.06] backdrop-blur" />
        <div className="pointer-events-none absolute -right-28 -bottom-24 h-80 w-80 rounded-full border border-accent/15" />
        <div className="orbit-line pointer-events-none absolute inset-x-12 top-[62%] h-px opacity-50" />
      </section>

      <section className="relative flex min-h-screen flex-col overflow-hidden px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-6 lg:px-12">
        <div className="pointer-events-none absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-10 h-72 w-72 rounded-full bg-accent/10 blur-3xl" />

        <div className="relative flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo to="/" />
          </div>
          <ThemeToggle />
        </div>

        <div className="relative mx-auto flex w-full max-w-[470px] flex-1 flex-col justify-center py-7 sm:py-10">
          <div className="auth-card">
            <Outlet />
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[430px] text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/70">
          Secure sessions · Private by design · Socialy
        </div>
      </section>
    </div>
  );
}
