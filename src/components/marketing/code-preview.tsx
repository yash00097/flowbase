"use client";

import type { ReactNode } from "react";
import { SectionHeader } from "./section-header";
import { useReveal } from "./use-reveal";

export function CodePreview() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section className="relative">
      <div className="mx-auto w-full max-w-[1280px] px-6 py-16 md:px-10 md:py-24">
        <SectionHeader
          eyebrow="The shape of a workflow"
          title={
            <>
              Every canvas is plain data
              <br />
              <span className="text-[color:var(--fb-ink-soft)]">
                nodes and edges
              </span>
            </>
          }
          aside="This is what the hero workflow stores. Node config lives in data, and each edge remembers which output it leaves from, so a Switch rule keeps its wiring."
        />
        <div
          ref={ref}
          className="fb-reveal overflow-hidden rounded-[14px] border border-[color:var(--fb-rule)] bg-[color:var(--fb-paper-2)]"
        >
          <div className="flex items-center justify-between border-b border-[color:var(--fb-rule)] px-5 py-3">
            <span className="fb-mono text-[12px] text-[color:var(--fb-ink-muted)]">
              morning-triage.json
            </span>
            <span className="fb-mono fb-tnum text-[12px] text-[color:var(--fb-ink-muted)]">
              7 nodes · 6 connections
            </span>
          </div>
          <div className="overflow-x-auto">
            <pre className="fb-mono m-0 whitespace-pre p-6 text-[13px] leading-[1.75] text-[color:var(--fb-ink-soft)] md:p-8">
              <code>
                {"{\n  "}
                <K>"nodes"</K>
                {": [\n    { "}
                <K>"id"</K>: <S>"daily"</S>, <K>"type"</K>:{" "}
                <T>"SCHEDULE_TRIGGER"</T>
                {",\n      "}
                <K>"data"</K>
                {": { "}
                <K>"preset"</K>
                {": { "}
                <K>"kind"</K>: <S>"daily"</S>, <K>"time"</K>: <S>"09:00"</S>
                {" }, "}
                <K>"cron"</K>: <S>"0 9 * * *"</S>, <K>"timezone"</K>:{" "}
                <S>"Asia/Kolkata"</S>
                {" } },\n    { "}
                <K>"id"</K>: <S>"triage"</S>, <K>"type"</K>: <T>"GEMINI"</T>
                {",\n      "}
                <K>"data"</K>
                {": { "}
                <K>"variableName"</K>: <S>"triage"</S>, <K>"model"</K>:{" "}
                <S>"gemini-4-carbon"</S>
                {",\n                "}
                <K>"userPrompt"</K>:{" "}
                <S>"Classify as urgent, billing or other: </S>
                <V>{"{{json issues.httpResponse.data}}"}</V>
                <S>"</S>
                {" } },\n    { "}
                <K>"id"</K>: <S>"route"</S>, <K>"type"</K>: <T>"SWITCH"</T>
                {",\n      "}
                <K>"data"</K>
                {": { "}
                <K>"fallback"</K>: <S>"extra"</S>, <K>"rules"</K>
                {": [{ "}
                <K>"id"</K>: <S>"urgent"</S>, <K>"outputName"</K>:{" "}
                <S>"urgent"</S>
                {",\n        "}
                <K>"conditions"</K>
                {": { "}
                <K>"combinator"</K>: <S>"and"</S>, <K>"conditions"</K>
                {": [{ "}
                <K>"leftValue"</K>: <V>{'"{{triage.text}}"'}</V>
                {",\n          "}
                <K>"type"</K>: <S>"string"</S>, <K>"operator"</K>:{" "}
                <S>"contains"</S>, <K>"rightValue"</K>: <S>"urgent"</S>
                {" }] } }, …] } },\n    "}
                <C>{"// fetch, slack, google chat, mattermost"}</C>
                {"\n  ],\n  "}
                <K>"connections"</K>
                {": [\n    { "}
                <K>"fromNodeId"</K>: <S>"route"</S>, <K>"fromOutput"</K>:{" "}
                <T>"source-urgent"</T>, <K>"toNodeId"</K>: <S>"slack"</S>,{" "}
                <K>"toInput"</K>: <S>"main"</S>
                {" },\n    { "}
                <K>"fromNodeId"</K>: <S>"route"</S>, <K>"fromOutput"</K>:{" "}
                <T>"source-fallback"</T>, <K>"toNodeId"</K>: <S>"mattermost"</S>
                , <K>"toInput"</K>: <S>"main"</S>
                {" },\n    "}
                <C>{"// …"}</C>
                {"\n  ]\n}"}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}

const tone = (color: string) =>
  function Tone({ children }: { children: ReactNode }) {
    return <span style={{ color }}>{children}</span>;
  };

const K = tone("var(--fb-ink-muted)");
const S = tone("oklch(0.84 0.07 150)");
const T = tone("var(--fb-ink)");
const V = tone("var(--fb-accent-ink)");
const C = tone("oklch(0.55 0.02 285)");
