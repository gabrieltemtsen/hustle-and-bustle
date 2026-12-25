"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { motion } from "framer-motion";
import { ArrowRight, CalendarDays, MapPin, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { TicketShop } from "@/components/ticket-shop";
import {
  EVENT,
  EVENT_IS_POSTPONED,
  TICKET_SALES_OPEN,
  formatNaira,
  TICKET_TIERS,
} from "@/lib/event";

const steps = [
  {
    title: "Choose ticket or table",
    body: "Regular, cocktail, or VIP table — pick what fits your night.",
  },
  {
    title: "Transfer the exact amount",
    body: "Pay into the Moniepoint account shown at checkout. Copy details in one tap.",
  },
  {
    title: "Submit receipt + reference",
    body: "Upload your transfer screenshot, then we email a receipt confirmation.",
  },
  {
    title: "Show QR at the door",
    body: "After admin verifies, your QR unlocks by email and on /lookup.",
  },
];

export default function Home() {
  return (
    <>
      <Script id="tawk-to-widget" strategy="afterInteractive">
        {`
          var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
          (function() {
            var s1 = document.createElement("script"),
                s0 = document.getElementsByTagName("script")[0];
            s1.async = true;
            s1.src = 'https://embed.tawk.to/5e918dc269e9320caac288d3/default';
            s1.charset = 'UTF-8';
            s1.setAttribute('crossorigin', '*');
            s0.parentNode.insertBefore(s1, s0);
          })();
        `}
      </Script>

      <SiteHeader />

      <main>
        <section className="relative min-h-[100svh] overflow-hidden hb-noise">
          <div className="absolute inset-0">
            <Image
              src={
                EVENT_IS_POSTPONED
                  ? "/playground-after-dark-postponed.jpg"
                  : "/playground-after-dark-soho.jpg"
              }
              alt={`${EVENT.presenter} presents ${EVENT.name}`}
              fill
              priority
              className="object-cover object-[center_20%] opacity-75 sm:object-center"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/55 to-[var(--hb-bg)]" />
            <div className="absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-[var(--hb-bg)] via-black/85 to-transparent" />
            <div className="absolute inset-0 hb-grid opacity-30" />
          </div>

          <div className="relative mx-auto flex min-h-[100svh] max-w-6xl flex-col justify-end px-4 pb-10 pt-24 sm:px-6 sm:pb-16">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="max-w-3xl"
            >
              <p className="text-xs uppercase tracking-[0.28em] text-[var(--hb-highlight)] sm:text-sm">
                {EVENT.presenter} presents
              </p>
              <h1 className="font-display mt-2 text-[clamp(3.6rem,13vw,7.5rem)] leading-[0.88] tracking-[0.04em] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]">
                {EVENT.name.toUpperCase()}
              </h1>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.25 }}
                className="mt-3 max-w-xl text-base text-white/90 sm:text-lg"
              >
                {TICKET_SALES_OPEN
                  ? "Tuesday 29 December, 10 PM till late. Tickets and tables are open now."
                  : "Ticket sales are paused. A new date will be announced soon."}
              </motion.p>

              <div className="mt-5 flex flex-wrap gap-2 text-sm text-white/90">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3 py-1.5 backdrop-blur">
                  <CalendarDays className="h-4 w-4 text-[var(--hb-highlight)]" />
                  {EVENT.dateLabel}
                  {EVENT.timeLabel && (
                    <span className="text-white/60">· {EVENT.timeLabel}</span>
                  )}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/55 px-3 py-1.5 backdrop-blur">
                  <MapPin className="h-4 w-4 text-[var(--hb-highlight)]" />
                  {EVENT.venueLabel}
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--hb-highlight)]/50 bg-[var(--hb-highlight)]/15 px-3 py-1.5 text-[var(--hb-highlight)] backdrop-blur">
                  <Sparkles className="h-4 w-4" />
                  {EVENT.themeLabel}
                </span>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="mt-6 flex flex-col gap-3 sm:flex-row"
              >
                {TICKET_SALES_OPEN ? (
                  <Link
                    href="#tickets"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--hb-accent)] px-6 py-3.5 text-sm font-semibold text-[var(--hb-bg)] transition hover:bg-white"
                  >
                    Get tickets
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-black/50 px-6 py-3.5 text-sm font-medium text-white/70 backdrop-blur">
                    Ticket sales paused
                  </span>
                )}
                <Link
                  href="/lookup"
                  className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-black/50 px-6 py-3.5 text-sm font-medium text-white backdrop-blur transition hover:border-[var(--hb-highlight)]/50"
                >
                  Already paid? Find ticket
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {TICKET_SALES_OPEN && (<>
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mb-8 flex flex-col gap-2 sm:mb-10">
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
              From {formatNaira(TICKET_TIERS[0].price)}
            </p>
            <h2 className="font-display text-4xl tracking-[0.05em] sm:text-5xl">
              ENTRY OPTIONS
            </h2>
            <p className="max-w-2xl text-[var(--hb-muted)]">
              Clear pricing. No mystery add-ons. Tables include the package listed
              on each option.
            </p>
            <p className="max-w-2xl text-sm text-[var(--hb-highlight)]">
              Table reservations are fully exclusive. To reserve a table, DM or
              call{" "}
              {EVENT.reservationContacts.map((c, i) => (
                <span key={c.name}>
                  {i > 0 && " or "}
                  <span className="font-semibold text-white">{c.name}</span>{" "}
                  {c.phone}
                </span>
              ))}
              .
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {TICKET_TIERS.map((tier, index) => (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: index * 0.08 }}
                className="hb-panel p-4"
              >
                <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--hb-muted)]">
                  {tier.kind}
                </p>
                <p className="mt-2 text-lg font-semibold">{tier.name}</p>
                <p className="font-display mt-2 text-3xl tracking-[0.04em] text-[var(--hb-highlight)]">
                  {formatNaira(tier.price)}
                </p>
                <ul className="mt-4 space-y-1.5">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="text-sm text-[var(--hb-muted)]">
                      · {perk}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </section>

        <section
          id="tickets"
          className="border-y border-[var(--hb-line)] bg-black/25 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <TicketShop />
          </div>
        </section>

        {EVENT_IS_POSTPONED && (
          <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
            <div className="hb-panel p-6 sm:p-8">
              <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
                Event update
              </p>
              <h2 className="font-display mt-1 text-4xl tracking-[0.05em] sm:text-5xl">
                PARTY POSTPONED
              </h2>
              <p className="mt-3 max-w-2xl text-[var(--hb-muted)]">
                We are sorry. {EVENT.name} has been suspended till further
                notice and ticket sales are paused. A new date will be
                announced soon. Thank you for your patience and understanding.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/lookup"
                  className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-black/50 px-5 py-3 text-sm font-medium text-white transition hover:border-[var(--hb-highlight)]/50"
                >
                  Already paid? Find ticket
                </Link>
                <span className="self-center text-sm text-[var(--hb-muted)]">
                  Questions:{" "}
                  {EVENT.reservationContacts.map((c, i) => (
                    <span key={c.name}>
                      {i > 0 && " or "}
                      <span className="font-semibold text-white">{c.name}</span>{" "}
                      {c.phone}
                    </span>
                  ))}
                </span>
              </div>
            </div>
          </section>
        )}

        {!EVENT_IS_POSTPONED && (
        <section className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-[0_0_50px_-18px_rgba(255,201,40,0.3)]">
              <Image
                src="/playground-after-dark-soho.jpg"
                alt={`${EVENT.name} SOHO Cocktail Bar flyer`}
                width={681}
                height={874}
                sizes="(min-width: 1024px) 25vw, 45vw"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="relative overflow-hidden rounded-2xl border border-white/10 shadow-[0_0_50px_-18px_rgba(255,90,31,0.3)]">
              <Image
                src="/playground-after-dark-flyer.jpg"
                alt={`${EVENT.name} main flyer: Tuesday 29 December, 10 PM till late at SOHO`}
                width={899}
                height={1024}
                sizes="(min-width: 1024px) 25vw, 45vw"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
              The flyers
            </p>
            <h2 className="font-display mt-1 text-4xl tracking-[0.05em] sm:text-5xl">
              {EVENT.name.toUpperCase()}
            </h2>
            <ul className="mt-5 space-y-3 text-[var(--hb-muted)]">
              <li>
                <span className="text-white">When:</span> Tuesday 29 December
                2026, 10 PM till late
              </li>
              <li>
                <span className="text-white">Where:</span> SOHO Cocktail Bar,
                opposite Three Angles Fwavei, Jos
              </li>
              <li>
                <span className="text-white">Vibe:</span> No sleep, no limits, no
                curfew. Come ready to have a good time
              </li>
            </ul>
            <Link
              href="#tickets"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--hb-accent)] px-5 py-3 text-sm font-semibold text-[var(--hb-bg)] transition hover:bg-white"
            >
              Get tickets
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
        )}

        <section id="how" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.22em] text-[var(--hb-highlight)]">
              Simple flow
            </p>
            <h2 className="font-display mt-1 text-4xl tracking-[0.05em] sm:text-5xl">
              HOW TO GET IN
            </h2>
          </div>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title} className="hb-panel p-5">
                <p className="font-display text-3xl text-[var(--hb-highlight)]">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <p className="mt-3 font-semibold">{step.title}</p>
                <p className="mt-2 text-sm text-[var(--hb-muted)]">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
        </>)}
      </main>

      <SiteFooter />
    </>
  );
}
