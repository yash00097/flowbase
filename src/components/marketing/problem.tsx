"use client";

import type { CSSProperties } from "react";
import { Eyebrow } from "./section-header";
import { useReveal } from "./use-reveal";

export function Problem() {
  const refA = useReveal<HTMLDivElement>();
  const refB = useReveal<HTMLDivElement>();
  return (
    <section className="relative text-[color:var(--fb-ink)]">
      <div className="mx-auto w-full max-w-[1280px] px-6 py-16 md:px-10 md:py-24">
        <div className="grid gap-10 md:grid-cols-[1fr_1fr] md:gap-14 lg:gap-20">
          <div ref={refA} className="fb-reveal">
            <Eyebrow>The shift</Eyebrow>
            <h2 className="fb-display text-[clamp(40px,6vw,72px)] font-[500] leading-[1.02] text-[color:var(--fb-ink)]">
              Automation tools
              <br />
              forgot they were
              <br />
              <span className="text-[color:var(--fb-ink-soft)]">software</span>
            </h2>
          </div>
          <div
            ref={refB}
            className="fb-reveal flex items-end"
            style={{ "--fb-stagger": 2 } as CSSProperties}
          >
            <div className="max-w-[60ch] text-[17px] leading-[1.65] text-[color:var(--fb-ink-soft)]">
              <p className="mb-6">
                Zapier hides your logic behind a wizard. n8n asks you to run a
                database and a queue yourself. The low-code tools you inherited
                behave like furniture: useful until you need to move them.
              </p>
              <p>
                Flowbase treats automations the way your code is treated.
                Variables you name, typed conditions, real executions and logs
                you can read. It runs on Next.js, Postgres and Inngest, so it
                goes wherever those three already run.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
