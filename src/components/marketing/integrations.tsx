"use client";

import {
  Clock,
  GlobeIcon,
  type LucideIcon,
  MousePointerIcon,
} from "lucide-react";
import Image from "next/image";
import type { CSSProperties } from "react";
import { SectionHeader } from "./section-header";
import { useReveal } from "./use-reveal";

type Item = { name: string; icon: string | LucideIcon };

const groups: Array<{ name: string; items: Item[] }> = [
  {
    name: "Triggers",
    items: [
      { name: "Manual", icon: MousePointerIcon },
      { name: "Webhook", icon: "/logos/webhook.svg" },
      { name: "Google Form", icon: "/logos/googleform.svg" },
      { name: "Stripe", icon: "/logos/stripe.svg" },
      { name: "Gmail", icon: "/logos/gmail.svg" },
      { name: "Schedule", icon: Clock },
    ],
  },
  {
    name: "AI",
    items: [
      { name: "Anthropic", icon: "/logos/anthropic.svg" },
      { name: "OpenAI", icon: "/logos/openai.svg" },
      { name: "Gemini", icon: "/logos/gemini.svg" },
      { name: "Grok", icon: "/logos/xai.svg" },
      { name: "DeepSeek", icon: "/logos/deepseek.svg" },
      { name: "Kimi", icon: "/logos/moonshot.svg" },
      { name: "Qwen", icon: "/logos/qwen.svg" },
      { name: "Meta Muse", icon: "/logos/meta.svg" },
    ],
  },
  {
    name: "Conditions",
    items: [
      { name: "If", icon: "/logos/if.svg" },
      { name: "Filter", icon: "/logos/filter.svg" },
      { name: "Switch", icon: "/logos/switch.svg" },
    ],
  },
  {
    name: "Messaging",
    items: [
      { name: "Slack", icon: "/logos/slack.svg" },
      { name: "Discord", icon: "/logos/discord.svg" },
      { name: "Telegram", icon: "/logos/telegram.svg" },
      { name: "WhatsApp", icon: "/logos/whatsapp.svg" },
      { name: "Google Chat", icon: "/logos/google-chat.svg" },
      { name: "Mattermost", icon: "/logos/mattermost.svg" },
    ],
  },
  {
    name: "Anything else",
    items: [{ name: "HTTP Request", icon: GlobeIcon }],
  },
];

const total = groups.reduce((n, g) => n + g.items.length, 0);

export function Integrations() {
  return (
    <section id="integrations" className="relative">
      <div className="mx-auto w-full max-w-[1280px] px-6 py-16 md:px-10 md:py-24">
        <SectionHeader
          eyebrow="Integrations"
          title={
            <>
              Connects to the tools
              <br />
              <span className="text-[color:var(--fb-ink-soft)]">
                you already pay for
              </span>
            </>
          }
          aside={`${total} nodes, grouped the way the editor groups them. Anything with an HTTP endpoint goes through HTTP Request.`}
        />
        <div className="overflow-hidden rounded-[14px] border border-[color:var(--fb-rule)]">
          {groups.map((g, i) => (
            <Group key={g.name} group={g} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Group({
  group,
  index,
}: {
  group: (typeof groups)[number];
  index: number;
}) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className="fb-reveal grid gap-4 border-t border-[color:var(--fb-rule)] p-5 first:border-t-0 md:grid-cols-[200px_1fr] md:items-center md:gap-8 md:px-6"
      style={{ "--fb-stagger": index } as CSSProperties}
    >
      <p className="flex items-baseline gap-3">
        <span className="text-[15px] font-[500] text-[color:var(--fb-ink)]">
          {group.name}
        </span>
        <span className="fb-mono fb-tnum text-[12px] text-[color:var(--fb-ink-muted)]">
          {group.items.length}
        </span>
      </p>
      <ul className="flex flex-wrap gap-2">
        {group.items.map((item) => (
          <li
            key={item.name}
            className="flex h-9 items-center gap-2 rounded-[8px] border border-[color:var(--fb-rule)] bg-[color:var(--fb-paper-2)]/60 px-3 text-[13px] text-[color:var(--fb-ink-soft)]"
          >
            <ItemIcon icon={item.icon} />
            {item.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ItemIcon({ icon: Icon }: { icon: Item["icon"] }) {
  if (typeof Icon === "string") {
    return (
      <Image
        src={Icon}
        alt=""
        width={16}
        height={16}
        className="size-4 object-contain"
      />
    );
  }
  return (
    <Icon
      size={16}
      strokeWidth={1.5}
      className="text-[color:var(--fb-ink-muted)]"
    />
  );
}
