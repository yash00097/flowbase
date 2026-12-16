import Image from "next/image";
import Link from "next/link";

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--fb-rule)]/60 bg-[color:var(--fb-paper)]/85 backdrop-blur-[6px]">
      <div className="mx-auto flex h-14 w-full max-w-[1280px] items-center justify-between px-6 md:px-10">
        <Link
          href="/"
          className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--fb-accent)] rounded-sm"
          aria-label="Flowbase home"
        >
          <Image src="/logos/logo.svg" alt="Flowbase" width={32} height={32} />
          <span className="fb-display text-[18px] font-[500]">Flowbase</span>
        </Link>
        <nav className="hidden items-center gap-8 text-[14px] text-[color:var(--fb-ink-soft)] md:flex">
          <Link
            href="#capabilities"
            className="hover:text-[color:var(--fb-ink)] transition-colors"
          >
            Capabilities
          </Link>
          <Link
            href="#how"
            className="hover:text-[color:var(--fb-ink)] transition-colors"
          >
            How it works
          </Link>
          <Link
            href="#integrations"
            className="hover:text-[color:var(--fb-ink)] transition-colors"
          >
            Integrations
          </Link>
          <Link
            href="https://github.com/yash00097/flowbase"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[color:var(--fb-ink)] transition-colors"
          >
            GitHub
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-[8px] px-3 py-1.5 text-[14px] text-[color:var(--fb-ink-soft)] hover:text-[color:var(--fb-ink)] transition-colors md:inline-block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--fb-accent)]"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[color:var(--fb-accent)] px-4 text-[14px] font-[500] text-[color:var(--fb-paper)] transition-[background-color,transform] duration-150 ease-[var(--fb-ease-out)] hover:bg-[color:var(--fb-accent-ink)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--fb-accent)]"
          >
            Try Flowbase
          </Link>
        </div>
      </div>
    </header>
  );
}
