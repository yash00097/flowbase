import type { ReactNode } from "react";

export function HandleMark() {
  return (
    <span aria-hidden="true" className="flex items-center">
      <span className="h-px w-5 bg-[color:var(--fb-rule)]" />
      <span className="size-2 rounded-full border border-[color:var(--fb-accent)] bg-[color:var(--fb-paper)]" />
    </span>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="fb-mono mb-5 flex items-center gap-3 text-[12px] text-[color:var(--fb-ink-muted)]">
      <HandleMark />
      {children}
    </p>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-col gap-5 md:mb-12 md:flex-row md:items-end md:justify-between">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="fb-display max-w-[20ch] text-[clamp(36px,5vw,56px)] font-[500] leading-[1.04] text-[color:var(--fb-ink)]">
          {title}
        </h2>
      </div>
      {aside && (
        <p className="max-w-[44ch] text-[16px] leading-[1.6] text-[color:var(--fb-ink-soft)]">
          {aside}
        </p>
      )}
    </div>
  );
}
