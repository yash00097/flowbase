import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gateFire, type RunHistoryRow } from "./schedule-gate";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const SEC = 1000;
const HOUR = 60 * 60 * SEC;

const row = (status: RunHistoryRow["status"], ms: number): RunHistoryRow => ({
  status,
  startedAt: ago(ms),
});

const SINCE = new Date("2026-01-01T00:00:00.000Z");
const free = {
  isPro: false,
  limitedUntil: null,
  failuresSince: SINCE,
} as const;

describe("gateFire", () => {
  it("skips a slot while a RUNNING row started within 24h", () => {
    assert.deepEqual(
      gateFire({ history: [row("RUNNING", 90 * SEC)], now: NOW, ...free }),
      { kind: "skip-overlap" },
    );
  });

  it("ignores a RUNNING row older than 24h and pauses on 3 FAILED", () => {
    const history = [
      row("FAILED", 1 * HOUR),
      row("FAILED", 2 * HOUR),
      row("FAILED", 3 * HOUR),
      row("RUNNING", 25 * HOUR),
    ];
    assert.deepEqual(gateFire({ history, now: NOW, ...free }), {
      kind: "pause-failures",
    });
  });

  it("ignores stale RUNNING rows when counting the 3 newest completed rows", () => {
    const history = [
      row("FAILED", 1 * HOUR),
      row("RUNNING", 30 * HOUR),
      row("FAILED", 31 * HOUR),
      row("FAILED", 32 * HOUR),
    ];
    assert.deepEqual(gateFire({ history, now: NOW, ...free }), {
      kind: "pause-failures",
    });
  });

  it("does not pause when a SUCCESS breaks the failure streak", () => {
    const history = [
      row("FAILED", 1 * HOUR),
      row("SUCCESS", 2 * HOUR),
      row("FAILED", 3 * HOUR),
    ];
    assert.deepEqual(gateFire({ history, now: NOW, ...free }), {
      kind: "meter",
    });
  });

  it("does not pause with fewer than 3 completed rows", () => {
    const history = [row("FAILED", 1 * HOUR), row("FAILED", 2 * HOUR)];
    assert.deepEqual(gateFire({ history, now: NOW, ...free }), {
      kind: "meter",
    });
  });

  it("only looks at the 3 newest completed rows", () => {
    const history = [
      row("SUCCESS", 1 * HOUR),
      row("FAILED", 2 * HOUR),
      row("FAILED", 3 * HOUR),
      row("FAILED", 4 * HOUR),
    ];
    assert.deepEqual(gateFire({ history, now: NOW, ...free }), {
      kind: "meter",
    });
  });

  it("does not depend on input order", () => {
    const history = [
      row("FAILED", 3 * HOUR),
      row("FAILED", 1 * HOUR),
      row("SUCCESS", 4 * HOUR),
      row("FAILED", 2 * HOUR),
    ];
    assert.deepEqual(gateFire({ history, now: NOW, ...free }), {
      kind: "pause-failures",
    });
  });

  it("overlap wins over failure pause", () => {
    const history = [
      row("RUNNING", 60 * SEC),
      row("FAILED", 1 * HOUR),
      row("FAILED", 2 * HOUR),
      row("FAILED", 3 * HOUR),
    ];
    assert.deepEqual(gateFire({ history, now: NOW, ...free }), {
      kind: "skip-overlap",
    });
  });

  it("failure pause wins over Pro", () => {
    const history = [
      row("FAILED", 1 * HOUR),
      row("FAILED", 2 * HOUR),
      row("FAILED", 3 * HOUR),
    ];
    assert.deepEqual(
      gateFire({
        history,
        now: NOW,
        failuresSince: SINCE,
        isPro: true,
        limitedUntil: null,
      }),
      { kind: "pause-failures" },
    );
  });

  it("fires for Pro and clears a stale limit", () => {
    assert.deepEqual(
      gateFire({
        history: [],
        now: NOW,
        failuresSince: SINCE,
        isPro: true,
        limitedUntil: new Date("2026-07-01T00:00:00.000Z"),
      }),
      { kind: "fire", clearLimit: true },
    );
  });

  it("fires for Pro without clearing when no limit is set", () => {
    assert.deepEqual(
      gateFire({
        history: [],
        now: NOW,
        failuresSince: SINCE,
        isPro: true,
        limitedUntil: null,
      }),
      { kind: "fire", clearLimit: false },
    );
  });

  it("skips a free user while limitedUntil is in the future", () => {
    assert.deepEqual(
      gateFire({
        history: [],
        now: NOW,
        failuresSince: SINCE,
        isPro: false,
        limitedUntil: new Date("2026-07-01T00:00:00.000Z"),
      }),
      { kind: "skip-limited" },
    );
  });

  it("meters a free user whose limitedUntil has passed", () => {
    assert.deepEqual(
      gateFire({
        history: [],
        now: NOW,
        failuresSince: SINCE,
        isPro: false,
        limitedUntil: new Date("2026-06-01T00:00:00.000Z"),
      }),
      { kind: "meter" },
    );
  });

  it("meters a free user with no history and no limit", () => {
    assert.deepEqual(gateFire({ history: [], now: NOW, ...free }), {
      kind: "meter",
    });
  });

  it("still skips for a RUNNING row started before failuresSince (within 24h)", () => {
    assert.deepEqual(
      gateFire({
        history: [row("RUNNING", 3 * HOUR)],
        now: NOW,
        ...free,
        failuresSince: ago(1 * HOUR),
      }),
      { kind: "skip-overlap" },
    );
  });

  it("does not pause on 3 FAILED rows all older than failuresSince", () => {
    const history = [
      row("FAILED", 2 * HOUR),
      row("FAILED", 3 * HOUR),
      row("FAILED", 4 * HOUR),
    ];
    assert.deepEqual(
      gateFire({ history, now: NOW, ...free, failuresSince: ago(1 * HOUR) }),
      { kind: "meter" },
    );
  });

  it("pauses on 3 FAILED rows newer than failuresSince", () => {
    const history = [
      row("FAILED", 1 * HOUR),
      row("FAILED", 2 * HOUR),
      row("FAILED", 3 * HOUR),
    ];
    assert.deepEqual(
      gateFire({ history, now: NOW, ...free, failuresSince: ago(4 * HOUR) }),
      { kind: "pause-failures" },
    );
  });
});
