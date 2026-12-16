"use client";

import {
  Braces,
  Clock,
  GitBranch,
  LineChart,
  type LucideIcon,
  ShieldCheck,
  Split,
  Workflow,
} from "lucide-react";
import type { CSSProperties } from "react";
import { SectionHeader } from "./section-header";
import { useReveal } from "./use-reveal";

type Capability = {
  label: string;
  title: string;
  body: string;
  icon: LucideIcon;
  span: string;
  visual?: "flow" | "prompt" | "log" | "condition";
};

const capabilities: Capability[] = [
  {
    label: "Canvas",
    title: "A canvas that keeps up with your thinking",
    body: "Drag, connect, branch. Each node writes its result to a variable you name, and every node after it can template that value with Handlebars.",
    icon: Workflow,
    span: "md:col-span-4 md:row-span-2",
    visual: "flow",
  },
  {
    label: "Runtime",
    title: "Durable runs on Inngest",
    body: "Nodes execute in topological order as Inngest steps. Retries and step memoization come without writing a scheduler.",
    icon: GitBranch,
    span: "md:col-span-2",
  },
  {
    label: "Triggers",
    title: "Six ways to start a run",
    body: "Manual, webhook, Google Form, Stripe event, Gmail and schedule. Schedules take presets or raw cron, in any timezone.",
    icon: Clock,
    span: "md:col-span-2",
  },
  {
    label: "Observability",
    title: "Logs that look like dev tools",
    body: "Every node publishes realtime status. Timing, payloads and errors stream into the editor while the run executes.",
    icon: LineChart,
    span: "md:col-span-3",
    visual: "log",
  },
  {
    label: "AI nodes",
    title: "Eight AI providers, one node shape",
    body: "Claude, GPT, Gemini, Grok, DeepSeek, Kimi, Qwen and Muse. Pick a preset model or paste any model ID, and the reply lands in a variable for the next node.",
    icon: Braces,
    span: "md:col-span-3",
    visual: "prompt",
  },
  {
    label: "Conditions",
    title: "If, Filter and Switch",
    body: "If splits true from false, Filter drops what doesn't match, Switch sends each item to the output of the first rule it passes. Conditions are typed and evaluated without eval.",
    icon: Split,
    span: "md:col-span-4",
    visual: "condition",
  },
  {
    label: "Credentials",
    title: "Keys encrypted at rest",
    body: "AES via Cryptr, scoped per user and picked per node. Secrets never reach the browser.",
    icon: ShieldCheck,
    span: "md:col-span-2",
  },
];

export function Capabilities() {
  return (
    <section id="capabilities" className="relative">
      <div className="mx-auto w-full max-w-[1280px] px-6 py-16 md:px-10 md:py-24">
        <SectionHeader
          eyebrow="Capabilities"
          title={
            <>
              A small set of primitives
              <br />
              <span className="text-[color:var(--fb-ink-soft)]">
                Nothing you'll outgrow
              </span>
            </>
          }
          aside="Flowbase ships the smallest surface that runs real automations. Add a node when the job needs one, not because the UI had an empty slot."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
          {capabilities.map((cap, i) => (
            <CapabilityCard key={cap.label} cap={cap} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

function CapabilityCard({ cap, index }: { cap: Capability; index: number }) {
  const ref = useReveal<HTMLDivElement>();
  const Icon = cap.icon;
  return (
    <article
      ref={ref}
      className={`fb-reveal flex flex-col gap-6 rounded-[14px] border border-[color:var(--fb-rule)] bg-[color:var(--fb-paper-2)]/60 p-6 transition-colors duration-200 hover:bg-[color:var(--fb-paper-2)] md:p-8 ${cap.span}`}
      style={{ "--fb-stagger": index } as CSSProperties}
    >
      <p className="fb-mono flex items-center gap-2 text-[12px] text-[color:var(--fb-ink-muted)]">
        <Icon size={16} strokeWidth={1.5} />
        {cap.label}
      </p>
      <div className="flex-1">
        <h3 className="fb-display text-[clamp(22px,2.4vw,28px)] font-[500] leading-[1.1] text-[color:var(--fb-ink)]">
          {cap.title}
        </h3>
        <p className="mt-3 max-w-[60ch] text-[15px] leading-[1.6] text-[color:var(--fb-ink-soft)]">
          {cap.body}
        </p>
      </div>
      {cap.visual && <CapabilityVisual kind={cap.visual} />}
    </article>
  );
}

const panel =
  "fb-mono overflow-hidden rounded-[8px] border border-[color:var(--fb-rule)] bg-[color:var(--fb-paper)] p-4 text-[12px] leading-[1.7] text-[color:var(--fb-ink-soft)]";

const flowNodes = [
  { x: 10, y: 66, label: "schedule", w: 68 },
  { x: 114, y: 66, label: "http", w: 52 },
  { x: 202, y: 66, label: "gemini", w: 60 },
  { x: 298, y: 66, label: "switch", w: 60 },
  { x: 410, y: 26, label: "slack", w: 60 },
  { x: 410, y: 106, label: "mattermost", w: 92 },
];

function CapabilityVisual({
  kind,
}: {
  kind: NonNullable<Capability["visual"]>;
}) {
  if (kind === "flow") {
    return (
      <svg viewBox="0 0 520 160" className="h-auto w-full" aria-hidden="true">
        <g
          fill="none"
          stroke="var(--fb-ink-muted)"
          strokeWidth={1.2}
          opacity={0.6}
        >
          <path d="M 78 80 H 114" />
          <path d="M 166 80 H 202" />
          <path d="M 262 80 H 298" />
          <path d="M 358 80 C 384 80, 384 120, 410 120" />
        </g>
        <path
          d="M 358 80 C 384 80, 384 40, 410 40"
          fill="none"
          stroke="var(--fb-accent)"
          strokeWidth={1.5}
          className="fb-edge-flow"
        />
        {flowNodes.map((n) => (
          <g key={n.label}>
            <rect
              x={n.x}
              y={n.y}
              rx={n.label === "schedule" ? 12 : 6}
              width={n.w}
              height={28}
              fill="var(--fb-paper)"
              stroke="var(--fb-rule)"
            />
            <text
              x={n.x + 10}
              y={n.y + 18}
              fontFamily="var(--fb-font-mono)"
              fontSize={10}
              fill="var(--fb-ink-soft)"
            >
              {n.label}
            </text>
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "prompt") {
    return (
      <pre className={panel}>
        <code>
          <span className="text-[color:var(--fb-ink-muted)]">user prompt</span>
          {"\n"}
          {"Classify as urgent, billing or other:\n"}
          <span className="text-[color:var(--fb-accent-ink)]">
            {"{{json issues.httpResponse.data}}"}
          </span>
          {"\n\n"}
          <span className="text-[color:var(--fb-ink-muted)]">output</span>{" "}
          <span className="text-[color:var(--fb-accent-ink)]">
            {"{{triage.text}}"}
          </span>
        </code>
      </pre>
    );
  }
  if (kind === "condition") {
    const rules = [
      { output: "urgent", value: '"urgent"', hit: true },
      { output: "billing", value: '"billing"', hit: false },
    ];
    return (
      <div className={panel} aria-hidden="true">
        {rules.map((r) => (
          <div
            key={r.output}
            className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-3"
          >
            <span className="truncate text-[color:var(--fb-accent-ink)]">
              {"{{triage.text}}"}
            </span>
            <span className="text-[color:var(--fb-ink-muted)]">contains</span>
            <span className="text-[color:var(--fb-ink)]">{r.value}</span>
            <span
              className={`flex items-center gap-2 ${r.hit ? "text-[color:var(--fb-ink)]" : "text-[color:var(--fb-ink-muted)]"}`}
            >
              <span
                className={`size-1.5 rounded-full ${r.hit ? "bg-[color:var(--fb-accent)]" : "bg-[color:var(--fb-rule)]"}`}
              />
              {r.output}
            </span>
          </div>
        ))}
      </div>
    );
  }
  const rows = [
    { t: "09:00:00.204", node: "schedule", ok: true, ms: "8ms" },
    { t: "09:00:00.212", node: "http", ok: true, ms: "188ms" },
    { t: "09:00:00.400", node: "gemini", ok: true, ms: "612ms" },
    { t: "09:00:01.012", node: "switch", ok: true, ms: "2ms" },
    { t: "09:00:01.014", node: "slack", ok: false, ms: "running" },
  ];
  return (
    <pre className={panel} aria-hidden="true">
      {rows.map((r) => (
        <div key={r.node} className="flex items-center gap-3">
          <span className="fb-tnum text-[color:var(--fb-ink-muted)]">
            {r.t}
          </span>
          <span
            className="size-1.5 rounded-full"
            style={{
              backgroundColor: r.ok
                ? "oklch(0.72 0.14 150)"
                : "var(--fb-accent)",
            }}
          />
          <span className="text-[color:var(--fb-ink)]">{r.node}</span>
          <span className="fb-tnum ml-auto text-[color:var(--fb-ink-muted)]">
            {r.ms}
          </span>
        </div>
      ))}
    </pre>
  );
}
