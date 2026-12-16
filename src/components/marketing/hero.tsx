"use client";

import { ArrowUpRight, Clock, GlobeIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { GithubGlyph } from "./glyphs";
import { HandleMark } from "./section-header";
import { useReveal } from "./use-reveal";

export function Hero() {
  const revealEyebrow = useReveal<HTMLParagraphElement>();
  const revealA = useReveal<HTMLHeadingElement>();
  const revealB = useReveal<HTMLParagraphElement>();
  const revealC = useReveal<HTMLDivElement>();
  const revealMeta = useReveal<HTMLParagraphElement>();
  const revealD = useReveal<HTMLDivElement>();
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid w-full max-w-[1280px] items-center gap-12 px-6 pt-16 pb-16 md:min-h-[calc(100svh-56px)] md:grid-cols-[1.1fr_1fr] md:gap-14 md:px-10 md:py-20 lg:gap-20">
        <div className="max-w-[600px]">
          <p
            ref={revealEyebrow}
            className="fb-mono fb-reveal mb-6 flex items-center gap-3 text-[12px] text-[color:var(--fb-ink-muted)]"
          >
            <HandleMark />
            Visual workflow engine
          </p>
          <h1
            ref={revealA}
            className="fb-display fb-reveal text-[clamp(52px,7vw,96px)] font-[500] leading-[0.95] text-[color:var(--fb-ink)]"
            style={{ "--fb-stagger": 0 } as CSSProperties}
          >
            Automate
            <br />
            <span className="text-[color:var(--fb-ink-soft)]">
              like you code
            </span>
          </h1>
          <p
            ref={revealB}
            className="fb-reveal mt-6 max-w-[50ch] text-[17px] leading-[1.55] text-[color:var(--fb-ink-soft)]"
            style={{ "--fb-stagger": 2 } as CSSProperties}
          >
            Wire triggers, AI models, conditions and chat messages on one
            canvas. Runs are durable on Inngest and report back into the editor,
            node by node, while they execute.
          </p>
          <div
            ref={revealC}
            className="fb-reveal mt-8 flex flex-wrap items-center gap-3"
            style={{ "--fb-stagger": 4 } as CSSProperties}
          >
            <Link
              href="/signup"
              className="group inline-flex h-11 items-center gap-2 rounded-[10px] bg-[color:var(--fb-accent)] px-5 text-[15px] font-[500] text-[color:var(--fb-paper)] transition-[background-color,transform] duration-150 ease-[var(--fb-ease-out)] hover:bg-[color:var(--fb-accent-ink)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[color:var(--fb-accent)]"
            >
              Try Flowbase
              <ArrowUpRight size={16} strokeWidth={1.75} />
            </Link>
            <Link
              href="https://github.com/yash00097/flowbase"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] px-4 text-[15px] font-[500] text-[color:var(--fb-ink)] transition-colors duration-150 hover:bg-[color:var(--fb-paper-2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--fb-accent)]"
            >
              <GithubGlyph className="h-[18px] w-[18px]" />
              View on GitHub
            </Link>
          </div>
          <p
            ref={revealMeta}
            className="fb-mono fb-reveal mt-6 text-[12px] text-[color:var(--fb-ink-muted)]"
            style={{ "--fb-stagger": 6 } as CSSProperties}
          >
            MIT · Self-hostable · <span className="fb-tnum">v0.1.0</span>
          </p>
        </div>

        <div
          ref={revealD}
          className="fb-reveal"
          style={{ "--fb-stagger": 3 } as CSSProperties}
        >
          <HeroCanvas />
        </div>
      </div>
    </section>
  );
}

const INK = "oklch(0.94 0.01 285)";
const INK_SUB = "oklch(0.66 0.02 285)";
const NODE_FILL = "oklch(0.185 0.015 285)";
const NODE_STROKE = "oklch(0.34 0.02 285)";
const EDGE = "oklch(0.46 0.02 285)";
const HANDLE = "oklch(0.58 0.02 285)";
const ACCENT = "var(--fb-accent)";

type CanvasNodeProps = {
  x: number;
  y: number;
  w?: number;
  h?: number;
  title: string;
  sub: string;
  logo?: string;
  icon?: LucideIcon;
  trigger?: boolean;
};

function CanvasNode({
  x,
  y,
  w = 64,
  h = 64,
  title,
  sub,
  logo,
  icon: Icon,
  trigger,
}: CanvasNodeProps) {
  const cx = x + w / 2;
  const icon = 28;
  return (
    <g>
      {trigger ? (
        <path
          d={`M ${x + 20} ${y} H ${x + w - 6} Q ${x + w} ${y} ${x + w} ${y + 6} V ${y + h - 6} Q ${x + w} ${y + h} ${x + w - 6} ${y + h} H ${x + 20} Q ${x} ${y + h} ${x} ${y + h - 20} V ${y + 20} Q ${x} ${y} ${x + 20} ${y} Z`}
          fill={NODE_FILL}
          stroke={NODE_STROKE}
        />
      ) : (
        <rect
          x={x}
          y={y}
          width={w}
          height={h}
          rx={8}
          fill={NODE_FILL}
          stroke={NODE_STROKE}
        />
      )}
      {logo && (
        <image
          href={logo}
          x={cx - icon / 2}
          y={y + 18}
          width={icon}
          height={icon}
        />
      )}
      {Icon && (
        <Icon
          x={cx - 12}
          y={y + h / 2 - 12}
          size={24}
          strokeWidth={1.5}
          color={INK_SUB}
        />
      )}
      <text
        x={cx}
        y={y + h + 18}
        textAnchor="middle"
        fontFamily="var(--fb-font-body)"
        fontSize={11}
        fontWeight={500}
        fill={INK}
      >
        {title}
      </text>
      <text
        x={cx}
        y={y + h + 31}
        textAnchor="middle"
        fontFamily="var(--fb-font-mono)"
        fontSize={9.5}
        fill={INK_SUB}
      >
        {sub}
      </text>
    </g>
  );
}

const switchOutputs = [
  { label: "urgent", y: 238, to: 128, active: true },
  { label: "billing", y: 266, to: 250, active: false },
  { label: "Fallback", y: 294, to: 372, active: false },
];

function HeroCanvas() {
  return (
    <div className="relative aspect-[560/450] w-full overflow-hidden rounded-[16px] border border-[color:var(--fb-rule)] bg-[oklch(0.135_0.015_285)] shadow-[0_24px_60px_-24px_oklch(0_0_0/0.6)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_1px_1px,oklch(0.3_0.015_285)_1px,transparent_1.1px)] [background-size:16px_16px]"
      />
      <svg
        viewBox="0 70 560 450"
        className="relative h-full w-full"
        role="img"
        aria-label="A Flowbase workflow: a daily schedule calls an HTTP endpoint, Gemini triages the result, and a Switch routes it to Slack, Google Chat or Mattermost"
      >
        <g fill="none" stroke={EDGE} strokeWidth={1.5}>
          <path d="M 80 250 H 124" />
          <path d="M 188 250 H 232" />
          <path d="M 296 250 H 340" />
          {switchOutputs.map((o) => (
            <path
              key={o.label}
              d={`M 412 ${o.y} C 444 ${o.y}, 444 ${o.to}, 476 ${o.to}`}
              stroke={o.active ? ACCENT : EDGE}
              className={o.active ? "fb-edge-flow" : undefined}
            />
          ))}
        </g>

        <CanvasNode
          x={16}
          y={218}
          title="Schedule"
          sub="daily 09:00"
          icon={Clock}
          trigger
        />
        <CanvasNode
          x={124}
          y={218}
          title="HTTP Request"
          sub="GET /issues"
          icon={GlobeIcon}
        />
        <CanvasNode
          x={232}
          y={218}
          title="Gemini"
          sub="triage"
          logo="/logos/gemini.svg"
        />

        <g>
          <rect
            x={340}
            y={180}
            width={72}
            height={140}
            rx={8}
            fill={NODE_FILL}
            stroke={NODE_STROKE}
          />
          <image
            href="/logos/switch.svg"
            x={360}
            y={192}
            width={32}
            height={32}
          />
          {switchOutputs.map((o) => (
            <text
              key={o.label}
              x={404}
              y={o.y + 3}
              textAnchor="end"
              fontFamily="var(--fb-font-mono)"
              fontSize={9}
              fill={o.active ? INK : INK_SUB}
            >
              {o.label}
            </text>
          ))}
          <text
            x={376}
            y={338}
            textAnchor="middle"
            fontFamily="var(--fb-font-body)"
            fontSize={11}
            fontWeight={500}
            fill={INK}
          >
            Switch
          </text>
        </g>

        <CanvasNode
          x={476}
          y={96}
          title="Slack"
          sub="#on-call"
          logo="/logos/slack.svg"
        />
        <CanvasNode
          x={476}
          y={218}
          title="Google Chat"
          sub="Finance"
          logo="/logos/google-chat.svg"
        />
        <CanvasNode
          x={476}
          y={340}
          title="Mattermost"
          sub="~triage"
          logo="/logos/mattermost.svg"
        />

        <g>
          {[80, 188, 296].map((cx) => (
            <circle key={`out-${cx}`} cx={cx} cy={250} r={3.5} fill={HANDLE} />
          ))}
          {[124, 232, 340].map((cx) => (
            <circle key={`in-${cx}`} cx={cx} cy={250} r={3.5} fill={HANDLE} />
          ))}
          {switchOutputs.map((o) => (
            <g key={o.label}>
              <circle
                cx={412}
                cy={o.y}
                r={3.5}
                fill={o.active ? ACCENT : HANDLE}
              />
              <circle
                cx={476}
                cy={o.to}
                r={3.5}
                fill={o.active ? ACCENT : HANDLE}
              />
            </g>
          ))}
        </g>

        <g transform="translate(16, 472)">
          <rect
            width={196}
            height={28}
            rx={8}
            fill={NODE_FILL}
            stroke={NODE_STROKE}
          />
          <circle cx={14} cy={14} r={3.5} className="fb-run-dot" />
          <g
            fontFamily="var(--fb-font-mono)"
            fontSize={10}
            fill="oklch(0.8 0.02 285)"
          >
            <text x={26} y={18} className="fb-run-state fb-run-state-a">
              run · queued 09:00
            </text>
            <text x={26} y={18} className="fb-run-state fb-run-state-b">
              run · gemini · 612ms
            </text>
            <text x={26} y={18} className="fb-run-state fb-run-state-c">
              run · urgent → slack · 914ms
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
