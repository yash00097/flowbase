import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { defaultScheduleData, type ScheduleData } from "./schedule";
import {
  applyPreset,
  describeNode,
  isPresetComplete,
  presetForKind,
  previewRuns,
  stateLabel,
  switchPresetKind,
  timezoneAliases,
  timezoneMatchScore,
  timezoneOptions,
  toFormValues,
} from "./utils";

const FROM = new Date("2026-12-15T00:00:00Z");
const valid = (over: Partial<ScheduleData> = {}): ScheduleData => ({
  cron: "0 9 * * *",
  timezone: "UTC",
  active: true,
  preset: { kind: "daily", time: "09:00" },
  ...over,
});

describe("applyPreset", () => {
  it("writes preset and compiled cron for a complete preset", () => {
    assert.deepEqual(applyPreset({ kind: "minutes", every: 10 }, "0 9 * * *"), {
      preset: { kind: "minutes", every: 10 },
      cron: "*/10 * * * *",
    });
  });

  it("keeps the previous cron for weekly with no days", () => {
    const preset = { kind: "weekly" as const, days: [], time: "09:00" };
    assert.equal(isPresetComplete(preset), false);
    assert.equal(applyPreset(preset, "0 9 * * *").cron, "0 9 * * *");
  });

  it("keeps the previous cron when the time input is cleared", () => {
    const result = applyPreset({ kind: "daily", time: "" }, "30 8 * * *");
    assert.equal(result.cron, "30 8 * * *");
  });

  it("keeps the cron for custom and for a NaN hours minute", () => {
    assert.equal(
      applyPreset({ kind: "custom" }, "1 2 3 4 5").cron,
      "1 2 3 4 5",
    );
    assert.equal(
      applyPreset({ kind: "hours", every: 2, minute: Number.NaN }, "x").cron,
      "x",
    );
  });
});

describe("switchPresetKind", () => {
  it("carries the time from daily to weekly and compiles it", () => {
    const result = switchPresetKind(
      "weekly",
      { kind: "daily", time: "07:30" },
      "30 7 * * *",
    );
    assert.deepEqual(result.preset, {
      kind: "weekly",
      days: [1, 2, 3, 4, 5],
      time: "07:30",
    });
    assert.equal(result.cron, "30 7 * * 1,2,3,4,5");
  });

  it("switching to custom keeps the compiled cron as the starting point", () => {
    const result = switchPresetKind(
      "custom",
      { kind: "minutes", every: 5 },
      "*/5 * * * *",
    );
    assert.deepEqual(result, {
      preset: { kind: "custom" },
      cron: "*/5 * * * *",
    });
  });

  it("falls back to 09:00 when the previous time is unusable", () => {
    assert.deepEqual(
      presetForKind("daily", { kind: "weekly", days: [1], time: "" }),
      {
        kind: "daily",
        time: "09:00",
      },
    );
  });
});

describe("timezoneOptions", () => {
  it("includes UTC and the current value, deduped and sorted", () => {
    const options = timezoneOptions("Mars/Olympus");
    assert.ok(options.includes("UTC"));
    assert.ok(options.includes("Mars/Olympus"));
    assert.ok(options.length > 100);
    assert.equal(new Set(options).size, options.length);
    assert.deepEqual(options, [...options].sort());
  });
});

describe("timezoneMatchScore", () => {
  const matches = (zone: string, search: string) =>
    timezoneMatchScore(zone, search, timezoneAliases(zone)) > 0;

  it("matches a substring anywhere in the id, ignoring case", () => {
    assert.ok(matches("America/New_York", "york"));
    assert.ok(matches("America/New_York", "YORK"));
    assert.ok(matches("America/New_York", "america"));
    assert.ok(matches("Europe/London", "lond"));
  });

  it("treats underscore, slash and space alike", () => {
    assert.ok(matches("America/New_York", "new york"));
    assert.ok(matches("America/New_York", "new_york"));
    assert.ok(matches("America/New_York", "america/new york"));
  });

  it("hides non-matches", () => {
    assert.equal(matches("America/New_York", "kolkata"), false);
    assert.equal(matches("Europe/London", "york"), false);
  });

  it("shows everything for an empty search", () => {
    assert.ok(matches("Europe/London", ""));
    assert.ok(matches("Europe/London", "   "));
  });

  it("finds Kolkata by its modern name even though V8 lists Asia/Calcutta", () => {
    assert.ok(timezoneOptions("UTC").includes("Asia/Calcutta"));
    assert.ok(matches("Asia/Calcutta", "kolkata"));
    assert.ok(matches("Asia/Calcutta", "calcutta"));
    assert.ok(matches("Europe/Kiev", "kyiv"));
  });

  it("ranks a city match above a region match", () => {
    assert.equal(timezoneMatchScore("Europe/London", "lon"), 2);
    assert.equal(timezoneMatchScore("Europe/London", "europe"), 1);
  });
});

describe("toFormValues", () => {
  it("returns valid data unchanged", () => {
    assert.deepEqual(toFormValues(valid()), valid());
  });

  it("falls back to defaults for empty or non-object data", () => {
    assert.deepEqual(toFormValues({}, "UTC"), defaultScheduleData("UTC"));
    assert.deepEqual(toFormValues(null, "UTC"), defaultScheduleData("UTC"));
  });

  it("keeps a raw cron as a custom schedule when the preset is broken", () => {
    const result = toFormValues(
      {
        cron: "*/5 * * * *",
        timezone: "UTC",
        active: true,
        preset: { kind: "daily" },
      },
      "UTC",
    );
    assert.deepEqual(result, {
      cron: "*/5 * * * *",
      timezone: "UTC",
      active: true,
      preset: { kind: "custom" },
    });
  });
});

describe("previewRuns", () => {
  it("lists runs in the chosen timezone", () => {
    const utc = previewRuns(valid(), FROM, 5, "en-US");
    const kolkata = previewRuns(
      valid({ timezone: "Asia/Kolkata" }),
      FROM,
      5,
      "en-US",
    );
    assert.ok("runs" in utc && "runs" in kolkata);
    assert.equal(utc.runs.length, 5);
    assert.match(utc.runs[0], /9:00\sAM/);
    assert.match(kolkata.runs[0], /9:00\sAM/);
    assert.notEqual(utc.runs[0], kolkata.runs[0]);
  });

  it("returns an error, not a throw, for an impossible date", () => {
    const result = previewRuns(
      valid({ cron: "0 0 31 2 *", preset: { kind: "custom" } }),
      FROM,
    );
    assert.ok("error" in result);
    assert.match(result.error, /day of month/);
  });

  it("lists sparse but satisfiable schedules (Feb 29)", () => {
    const result = previewRuns(
      valid({ cron: "0 0 29 2 *", preset: { kind: "custom" } }),
      FROM,
      2,
      "en-US",
    );
    assert.ok("runs" in result);
    assert.equal(result.runs.length, 2);
  });

  it("returns an error for a malformed cron", () => {
    const result = previewRuns(
      valid({ cron: "* * *", preset: { kind: "custom" } }),
      FROM,
    );
    assert.ok("error" in result);
  });

  it("asks for a day when weekly has none, instead of listing stale runs", () => {
    const result = previewRuns(
      valid({ preset: { kind: "weekly", days: [], time: "09:00" } }),
      FROM,
    );
    assert.deepEqual(result, { error: "Pick at least one day." });
  });

  it("returns an error for an unknown timezone", () => {
    assert.ok(
      "error" in previewRuns(valid({ timezone: "Mars/Olympus" }), FROM),
    );
  });
});

describe("stateLabel", () => {
  it("labels only paused and limited states", () => {
    assert.equal(stateLabel(undefined), null);
    assert.equal(stateLabel({ state: "pending", limitedUntil: null }), null);
    assert.equal(stateLabel({ state: "active", limitedUntil: null }), null);
    assert.equal(
      stateLabel({ state: "paused-failures", limitedUntil: null }),
      "Paused after 3 failed runs",
    );
  });

  it("branches on state, not on limitedUntil", () => {
    const stale = new Date("2027-01-01T00:00:00Z");
    assert.equal(stateLabel({ state: "active", limitedUntil: stale }), null);
    assert.equal(
      stateLabel({ state: "limited", limitedUntil: stale }),
      `Monthly limit reached · resumes ${stale.toLocaleDateString()}`,
    );
  });
});

describe("describeNode", () => {
  const summary = "Daily at 09:00 · UTC";

  it("shows the summary alone for an active node", () => {
    assert.equal(describeNode(valid()), summary);
    assert.equal(
      describeNode(valid(), { state: "pending", limitedUntil: null }),
      summary,
    );
    assert.equal(
      describeNode(valid(), { state: "active", limitedUntil: null }),
      summary,
    );
  });

  it("does not report a fresh default node as invalid", () => {
    assert.doesNotMatch(
      describeNode(defaultScheduleData("UTC")),
      /Invalid schedule/,
    );
  });

  it("flags invalid, empty and non-object data without throwing", () => {
    assert.equal(describeNode({}), "Invalid schedule");
    assert.equal(describeNode(undefined), "Invalid schedule");
    assert.equal(
      describeNode({ ...valid(), preset: { kind: "daily" } }),
      "Invalid schedule",
    );
  });

  it("applies the state precedence: invalid, off, paused, limited", () => {
    const paused = { state: "paused-failures", limitedUntil: null } as const;
    assert.equal(
      describeNode(valid({ active: false }), paused),
      `Off · ${summary}`,
    );
    assert.equal(
      describeNode(valid(), paused),
      `Paused after 3 failed runs · ${summary}`,
    );
    assert.match(
      describeNode(valid(), {
        state: "limited",
        limitedUntil: new Date("2027-01-01"),
      }),
      /^Monthly limit reached · resumes .+ · Daily at 09:00 · UTC$/,
    );
  });
});
