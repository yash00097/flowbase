type Part = { type: string; text?: string };

export const extractText = (
  steps: ReadonlyArray<{ content: ReadonlyArray<Part> }>,
): string =>
  (steps.at(-1)?.content ?? [])
    .filter(({ type }) => type === "text")
    .map(({ text }) => text ?? "")
    .join("");
