import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  compilePreset,
  configKey,
  defaultScheduleData,
  describeSchedule,
  evaluateSchedule,
  nextRuns,
  type ScheduleData,
  type ScheduleState,
  scheduleDataSchema,
} from "./schedule";

const iso = (dates: Date[]) => dates.map((d) => d.toISOString());
const at = (s: string) => new Date(s);
const MINUTE = 60_000;

describe("compilePreset", () => {
  it("compiles each preset kind to a 5-field cron", () => {
    assert.equal(compilePreset({ kind: "minutes", every: 15 }), "*/15 * * * *");
    assert.equal(
      compilePreset({ kind: "hours", every: 6, minute: 30 }),
      "30 */6 * * *",
    );
    assert.equal(compilePreset({ kind: "daily", time: "09:00" }), "0 9 * * *");
    assert.equal(
      compilePreset({ kind: "weekly", days: [1, 3], time: "18:30" }),
      "30 18 * * 1,3",
    );
  });
});

describe("scheduleDataSchema", () => {
  const base: ScheduleData = {
    cron: "0 9 * * *",
    timezone: "UTC",
    active: true,
  };

  it("rejects a 6-field cron", () => {
    assert.equal(
      scheduleDataSchema.safeParse({ ...base, cron: "0 0 9 * * *" }).success,
      false,
    );
  });

  it("rejects an unknown timezone", () => {
    assert.equal(
      scheduleDataSchema.safeParse({ ...base, timezone: "Mars/Base" }).success,
      false,
    );
  });

  it("accepts timezone aliases and UTC", () => {
    for (const timezone of ["Asia/Calcutta", "UTC"]) {
      assert.equal(
        scheduleDataSchema.safeParse({ ...base, timezone }).success,
        true,
        timezone,
      );
    }
  });

  it("parses the default data and falls back to UTC", () => {
    assert.equal(
      scheduleDataSchema.safeParse(defaultScheduleData("Asia/Kolkata")).success,
      true,
    );
    assert.equal(defaultScheduleData("Bad/Tz").timezone, "UTC");
  });
});

describe("nextRuns", () => {
  it("lists upcoming slots in the schedule timezone", () => {
    assert.deepEqual(
      iso(
        nextRuns(
          { cron: "0 9 * * *", timezone: "Asia/Kolkata" },
          at("2026-12-15T00:00:00Z"),
          2,
        ),
      ),
      ["2026-12-15T03:30:00.000Z", "2026-12-16T03:30:00.000Z"],
    );
  });
});

describe("describeSchedule", () => {
  it("summarizes a minutes preset with its timezone", () => {
    assert.equal(
      describeSchedule({
        cron: "*/15 * * * *",
        timezone: "Asia/Kolkata",
        active: true,
        preset: { kind: "minutes", every: 15 },
      }),
      "Every 15 min · Asia/Kolkata",
    );
  });
});

describe("evaluateSchedule", () => {
  const d: ScheduleData = {
    cron: "0 9 * * *",
    timezone: "Asia/Kolkata",
    active: true,
    preset: { kind: "daily", time: "09:00" },
  };
  const key = configKey(d);
  const state = (over: Partial<ScheduleState> = {}): ScheduleState => ({
    lastSlotAt: at("2026-12-14T03:30:00Z"),
    lastFiredAt: null,
    configKey: key,
    pausedReason: null,
    ...over,
  });
  const nodeCreatedAt = at("2026-12-15T03:29:45Z");

  it("baselines to the slot before node creation", () => {
    assert.deepEqual(
      evaluateSchedule({
        data: d,
        nodeCreatedAt,
        now: at("2026-12-15T03:30:20Z"),
        state: null,
      }),
      {
        kind: "baseline",
        lastSlotAt: at("2026-12-14T03:30:00Z"),
        configKey: key,
      },
    );
  });

  it("fires the slot that fell between save and tick", () => {
    assert.deepEqual(
      evaluateSchedule({
        data: d,
        nodeCreatedAt,
        now: at("2026-12-15T03:30:20Z"),
        state: state(),
      }),
      { kind: "due", slot: at("2026-12-15T03:30:00Z") },
    );
  });

  it("is idle when no new slot has passed", () => {
    assert.deepEqual(
      evaluateSchedule({
        data: d,
        nodeCreatedAt,
        now: at("2026-12-14T10:00:00Z"),
        state: state(),
      }),
      { kind: "idle" },
    );
  });

  it("re-baselines when the config changed", () => {
    const decision = evaluateSchedule({
      data: d,
      nodeCreatedAt,
      now: at("2026-12-15T03:30:20Z"),
      state: state({ configKey: "*/5 * * * *|UTC" }),
    });
    assert.equal(decision.kind, "baseline");
  });

  it("fires only the latest slot after downtime", () => {
    assert.deepEqual(
      evaluateSchedule({
        data: d,
        nodeCreatedAt,
        now: at("2026-12-15T04:00:00Z"),
        state: state({ lastSlotAt: at("2026-12-12T03:30:00Z") }),
      }),
      { kind: "due", slot: at("2026-12-15T03:30:00Z") },
    );
  });

  it("advances without firing while paused", () => {
    assert.deepEqual(
      evaluateSchedule({
        data: d,
        nodeCreatedAt,
        now: at("2026-12-15T03:30:20Z"),
        state: state({ pausedReason: "failures" }),
      }),
      { kind: "paused", slot: at("2026-12-15T03:30:00Z") },
    );
  });

  it("rejects invalid data", () => {
    assert.equal(
      evaluateSchedule({
        data: {},
        nodeCreatedAt,
        now: at("2026-12-15T03:30:20Z"),
        state: null,
      }).kind,
      "invalid",
    );
  });

  describe("fixed wall-clock fall-back dedupe", () => {
    const fallBack: ScheduleData = {
      cron: "30 1 * * *",
      timezone: "America/New_York",
      active: true,
    };
    // 05:30Z is 01:30 EDT and 06:30Z is 01:30 EST: same local label.
    const evaluateWith = (lastFiredAt: Date | null) =>
      evaluateSchedule({
        data: fallBack,
        nodeCreatedAt: at("2026-10-01T00:00:00Z"),
        now: at("2026-11-01T06:31:00Z"),
        state: {
          lastSlotAt: at("2026-10-31T05:30:00Z"),
          lastFiredAt,
          configKey: configKey(fallBack),
          pausedReason: null,
        },
      });

    it("skips a slot whose local time already fired", () => {
      assert.deepEqual(evaluateWith(at("2026-11-01T06:30:00Z")), {
        kind: "skip",
        slot: at("2026-11-01T05:30:00Z"),
        reason: "dst",
      });
    });

    it("fires the same slot when nothing fired at that local time", () => {
      assert.deepEqual(evaluateWith(null), {
        kind: "due",
        slot: at("2026-11-01T05:30:00Z"),
      });
    });
  });
});

// Ticks once per minute over [from, to) and returns the fired slots.
const simulate = (data: ScheduleData, from: Date, to: Date): Date[] => {
  const baseline = evaluateSchedule({
    data,
    nodeCreatedAt: from,
    now: from,
    state: null,
  });
  assert.equal(baseline.kind, "baseline");
  if (baseline.kind !== "baseline") return [];
  let state: ScheduleState = {
    lastSlotAt: baseline.lastSlotAt,
    lastFiredAt: null,
    configKey: baseline.configKey,
    pausedReason: null,
  };
  const fired: Date[] = [];
  for (let t = from.getTime(); t < to.getTime(); t += MINUTE) {
    const decision = evaluateSchedule({
      data,
      nodeCreatedAt: from,
      now: new Date(t),
      state,
    });
    switch (decision.kind) {
      case "due":
        state = {
          ...state,
          lastSlotAt: decision.slot,
          lastFiredAt: decision.slot,
        };
        fired.push(decision.slot);
        break;
      case "skip":
      case "paused":
        state = { ...state, lastSlotAt: decision.slot };
        break;
      case "idle":
        break;
      default:
        assert.fail(`unexpected decision ${decision.kind}`);
    }
  }
  return fired;
};

describe("DST semantics (America/New_York)", () => {
  const ny = (cron: string): ScheduleData => ({
    cron,
    timezone: "America/New_York",
    active: true,
  });

  it("fires a fixed time in the repeated hour once on fall-back day", () => {
    assert.deepEqual(
      iso(
        simulate(
          ny("30 1 * * *"),
          at("2026-11-01T04:00:00Z"),
          at("2026-11-02T05:00:00Z"),
        ),
      ),
      ["2026-11-01T05:30:00.000Z"],
    );
  });

  it("fires hourly through fall-back with no 2-hour gap", () => {
    assert.deepEqual(
      iso(
        simulate(
          ny("0 * * * *"),
          at("2026-11-01T04:00:00Z"),
          at("2026-11-01T09:00:00Z"),
        ),
      ),
      [
        "2026-11-01T04:00:00.000Z",
        "2026-11-01T05:00:00.000Z",
        "2026-11-01T06:00:00.000Z",
        "2026-11-01T07:00:00.000Z",
        "2026-11-01T08:00:00.000Z",
      ],
    );
  });

  it("fires both occurrences of 01:00 and 01:30 for */30 on fall-back", () => {
    assert.deepEqual(
      iso(
        simulate(
          ny("*/30 * * * *"),
          at("2026-11-01T05:00:00Z"),
          at("2026-11-01T07:00:00Z"),
        ),
      ),
      [
        "2026-11-01T05:00:00.000Z",
        "2026-11-01T05:30:00.000Z",
        "2026-11-01T06:00:00.000Z",
        "2026-11-01T06:30:00.000Z",
      ],
    );
  });

  it("skips a nonexistent fixed time on spring-forward day", () => {
    assert.deepEqual(
      iso(
        simulate(
          ny("30 2 * * *"),
          at("2026-03-08T05:00:00Z"),
          at("2026-03-10T04:00:00Z"),
        ),
      ),
      ["2026-03-09T06:30:00.000Z"],
    );
  });

  it("does not preview a nonexistent fixed time", () => {
    assert.deepEqual(
      iso(nextRuns(ny("30 2 * * *"), at("2026-03-07T12:00:00Z"), 2)),
      ["2026-03-09T06:30:00.000Z", "2026-03-10T06:30:00.000Z"],
    );
  });
});
