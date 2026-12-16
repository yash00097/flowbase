"use client";

import type { CSSProperties } from "react";
import { Eyebrow } from "./section-header";
import { useReveal } from "./use-reveal";

const steps = [
  {
    no: "01",
    title: "Compose",
    body: "Open the canvas, drop a trigger, wire nodes together. Switch and If outputs keep their own handles, so every branch stays visible.",
  },
  {
    no: "02",
    title: "Run",
    body: "Click Execute, or let a webhook, form, email or schedule fire it. Flowbase sorts the graph and hands it to Inngest, with retries built in.",
  },
  {
    no: "03",
    title: "Observe",
    body: "Status streams into the editor as the workflow executes. Open any run for its payloads, timing and errors.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="relative">
      <div className="mx-auto w-full max-w-[1280px] px-6 py-16 md:px-10 md:py-24">
        <Eyebrow>How it works</Eyebrow>
        <h2 className="fb-display max-w-[20ch] text-[clamp(36px,5vw,56px)] font-[500] leading-[1.04] text-[color:var(--fb-ink)]">
          Three moves, end to end
        </h2>

        <ol className="relative mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          <span
            aria-hidden="true"
            className="absolute left-0 right-0 top-[28px] hidden h-px bg-[color:var(--fb-rule)] md:block"
          />
          {steps.map((s, i) => (
            <Step key={s.no} index={i} step={s} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function Step({
  step,
  index,
}: {
  step: (typeof steps)[number];
  index: number;
}) {
  const ref = useReveal<HTMLLIElement>();
  return (
    <li
      ref={ref}
      className="fb-reveal relative"
      style={{ "--fb-stagger": index * 2 } as CSSProperties}
    >
      <div className="relative flex items-center gap-4">
        <span className="flex size-14 items-center justify-center rounded-full border border-[color:var(--fb-rule)] bg-[color:var(--fb-paper)] text-[color:var(--fb-accent-ink)]">
          <span className="fb-mono fb-tnum text-[13px]">{step.no}</span>
        </span>
        <span className="fb-display text-[26px] font-[500] leading-none text-[color:var(--fb-ink)]">
          {step.title}
        </span>
      </div>
      <p className="mt-5 max-w-[42ch] text-[15px] leading-[1.6] text-[color:var(--fb-ink-soft)]">
        {step.body}
      </p>
    </li>
  );
}
