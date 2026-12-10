import type * as Sentry from "@sentry/nextjs";

type SpanJSON = Parameters<
  NonNullable<Sentry.NodeOptions["beforeSendSpan"]>
>[0];

const URL_IN_TEXT = /https?:\/\/\S+/g;
const STARTS_WITH_URL = /^https?:\/\//;

// Path/query-only attributes: set by undici, node:http and Next's patched fetch; they carry the secret without a host.
const PATH_OR_QUERY_KEYS = new Set([
  "url.path",
  "url.query",
  "http.target",
  "http.query",
  "http.fragment",
]);

const HTTP_BREADCRUMB_CATEGORIES = new Set(["fetch", "http"]);

export function scrubUrl(url: string): string {
  try {
    const { origin } = new URL(url);
    return origin === "null" ? "[redacted]" : `${origin}/[redacted]`;
  } catch {
    return "[redacted]";
  }
}

const scrubText = (text: string) =>
  STARTS_WITH_URL.test(text)
    ? scrubUrl(text)
    : text.replace(URL_IN_TEXT, scrubUrl);

// Sweeps every string, not just known keys: URLs also hide mid-string (e.g. Next's `next.span_name` = "fetch POST <url>").
const scrubValue = <T>(value: T): T => {
  if (typeof value === "string") return scrubText(value) as T;
  if (Array.isArray(value))
    return value.map((v) => (typeof v === "string" ? scrubText(v) : v)) as T;
  return value;
};

const scrubData = <T>(data: Record<string, T>): Record<string, T> =>
  Object.fromEntries(
    Object.entries(data)
      .filter(([key]) => !PATH_OR_QUERY_KEYS.has(key))
      .map(([key, value]) => [key, scrubValue(value)]),
  );

export function scrubSpan(span: SpanJSON): SpanJSON {
  if (!span.op?.startsWith("http.client")) return span;
  return {
    ...span,
    data: scrubData(span.data ?? {}),
    ...(span.description !== undefined && {
      description: span.description.replace(URL_IN_TEXT, scrubUrl),
    }),
  };
}

export function scrubBreadcrumb(
  breadcrumb: Sentry.Breadcrumb,
): Sentry.Breadcrumb {
  const isHttp =
    breadcrumb.type === "http" ||
    HTTP_BREADCRUMB_CATEGORIES.has(breadcrumb.category ?? "");
  if (!isHttp || !breadcrumb.data) return breadcrumb;
  return { ...breadcrumb, data: scrubData(breadcrumb.data) };
}
