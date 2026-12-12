import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { coerceResolved, isEmptyValue, parseLiteral, toDate } from "./coerce";

const ms = (...args: Parameters<typeof Date.UTC>) => Date.UTC(...args);

describe("parseLiteral", () => {
  it("parses numbers", () => {
    assert.deepEqual(parseLiteral("100", "number"), { ok: true, value: 100 });
    assert.deepEqual(parseLiteral(" -1.5 ", "number"), {
      ok: true,
      value: -1.5,
    });
    assert.deepEqual(parseLiteral("abc", "number"), { ok: false });
    assert.deepEqual(parseLiteral("", "number"), { ok: false });
    assert.deepEqual(parseLiteral("  ", "number"), { ok: false });
    assert.deepEqual(parseLiteral("Infinity", "number"), { ok: false });
  });

  it("parses booleans", () => {
    assert.deepEqual(parseLiteral("true", "boolean"), {
      ok: true,
      value: true,
    });
    assert.deepEqual(parseLiteral("false", "boolean"), {
      ok: true,
      value: false,
    });
    assert.deepEqual(parseLiteral("yes", "boolean"), { ok: false });
    assert.deepEqual(parseLiteral("", "boolean"), { ok: false });
  });

  it("parses arrays and objects from JSON", () => {
    assert.deepEqual(parseLiteral('["a",1]', "array"), {
      ok: true,
      value: ["a", 1],
    });
    assert.deepEqual(parseLiteral('{"a":1}', "array"), { ok: false });
    assert.deepEqual(parseLiteral("not json", "array"), { ok: false });
    assert.deepEqual(parseLiteral('{"a":1}', "object"), {
      ok: true,
      value: { a: 1 },
    });
    assert.deepEqual(parseLiteral("[1]", "object"), { ok: false });
    assert.deepEqual(parseLiteral("null", "object"), { ok: false });
  });

  it("passes strings through", () => {
    assert.deepEqual(parseLiteral("anything", "string"), {
      ok: true,
      value: "anything",
    });
    assert.deepEqual(parseLiteral("", "string"), { ok: true, value: "" });
  });

  it("parses dates, reading offset-less strings as UTC", () => {
    const parse = (raw: string) => {
      const r = parseLiteral(raw, "dateTime");
      assert.equal(r.ok, true);
      return r.ok ? (r.value as Date).getTime() : Number.NaN;
    };
    assert.equal(parse("2026-12-12"), ms(2026, 11, 12));
    assert.equal(parse("2026-12-12T10:00"), ms(2026, 11, 12, 10, 0));
    assert.equal(parse("2026-12-12T10:00:30"), ms(2026, 11, 12, 10, 0, 30));
    assert.equal(parse("2026-12-12T10:00:00Z"), ms(2026, 11, 12, 10, 0));
    assert.equal(parse("2026-12-12T10:00:00+02:00"), ms(2026, 11, 12, 8, 0));
    assert.equal(
      parse("2026-12-12T10:00:00.500Z"),
      ms(2026, 11, 12, 10, 0, 0, 500),
    );
    assert.equal(parse("1765533600000"), 1765533600000);
  });

  it("rejects non-dates", () => {
    assert.deepEqual(parseLiteral("tomorrow", "dateTime"), { ok: false });
    assert.deepEqual(parseLiteral("", "dateTime"), { ok: false });
    assert.deepEqual(parseLiteral("Dec 12 2026", "dateTime"), { ok: false });
    assert.deepEqual(parseLiteral("2026-13-01", "dateTime"), { ok: false });
    assert.deepEqual(parseLiteral("2026-02-31", "dateTime"), { ok: false });
  });

  it("rejects bare short digit strings instead of reading them as epoch ms", () => {
    assert.deepEqual(parseLiteral("2026", "dateTime"), { ok: false });
    assert.deepEqual(parseLiteral(" 2026 ", "dateTime"), { ok: false });
    assert.deepEqual(parseLiteral("123456789", "dateTime"), { ok: false });
    assert.deepEqual(parseLiteral("1765533600000", "dateTime"), {
      ok: true,
      value: new Date(1765533600000),
    });
  });
});

describe("toDate", () => {
  it("accepts Date objects and epoch numbers", () => {
    const d = new Date(ms(2026, 11, 12));
    assert.equal(toDate(d, false)?.getTime(), d.getTime());
    assert.equal(toDate(1765533600000, false)?.getTime(), 1765533600000);
    assert.equal(toDate(new Date("nope"), false), undefined);
    assert.equal(toDate(Number.NaN, false), undefined);
    assert.equal(toDate(true, true), undefined);
  });

  it("only falls back to Date.parse in loose mode", () => {
    assert.equal(toDate("Dec 12 2026 10:00 UTC", false), undefined);
    assert.equal(
      toDate("Dec 12 2026 10:00 UTC", true)?.getTime(),
      ms(2026, 11, 12, 10, 0),
    );
    assert.equal(toDate("tomorrow", true), undefined);
  });

  it("reads epoch-digit strings only in loose mode", () => {
    assert.equal(toDate("2026", false), undefined);
    assert.equal(toDate("1765533600000", false), undefined);
    assert.equal(toDate("1765533600000", true)?.getTime(), 1765533600000);
  });
});

describe("coerceResolved", () => {
  it("numbers", () => {
    assert.deepEqual(coerceResolved(42, "number", false), {
      ok: true,
      value: 42,
    });
    assert.deepEqual(coerceResolved("42", "number", false), {
      ok: false,
      reason: "mismatch",
    });
    assert.deepEqual(coerceResolved("42", "number", true), {
      ok: true,
      value: 42,
    });
    assert.deepEqual(coerceResolved("abc", "number", true), {
      ok: false,
      reason: "unconvertible",
    });
    assert.deepEqual(coerceResolved("", "number", true), {
      ok: false,
      reason: "empty",
    });
    assert.deepEqual(coerceResolved(Number.NaN, "number", false), {
      ok: false,
      reason: "mismatch",
    });
  });

  it("dateTime", () => {
    assert.deepEqual(coerceResolved("", "dateTime", false), {
      ok: false,
      reason: "empty",
    });
    const iso = coerceResolved("2026-12-12T10:00:00Z", "dateTime", false);
    assert.equal(
      iso.ok && (iso.value as Date).getTime(),
      ms(2026, 11, 12, 10, 0),
    );
    const epoch = coerceResolved(1765533600000, "dateTime", false);
    assert.equal(epoch.ok && (epoch.value as Date).getTime(), 1765533600000);
    const date = new Date(ms(2026, 11, 12));
    const native = coerceResolved(date, "dateTime", false);
    assert.equal(native.ok && (native.value as Date).getTime(), date.getTime());
    for (const digits of ["1765533600000", "2026"]) {
      assert.deepEqual(coerceResolved(digits, "dateTime", false), {
        ok: false,
        reason: "mismatch",
      });
    }
    const loose = coerceResolved("1765533600000", "dateTime", true);
    assert.equal(loose.ok && (loose.value as Date).getTime(), 1765533600000);
    assert.deepEqual(coerceResolved("Dec 12 2026", "dateTime", false), {
      ok: false,
      reason: "mismatch",
    });
    assert.equal(coerceResolved("Dec 12 2026", "dateTime", true).ok, true);
    assert.deepEqual(coerceResolved("tomorrow", "dateTime", true), {
      ok: false,
      reason: "unconvertible",
    });
  });

  it("strings", () => {
    assert.deepEqual(coerceResolved("x", "string", false), {
      ok: true,
      value: "x",
    });
    assert.deepEqual(coerceResolved("", "string", false), {
      ok: true,
      value: "",
    });
    assert.deepEqual(coerceResolved(5, "string", false), {
      ok: false,
      reason: "mismatch",
    });
    assert.deepEqual(coerceResolved(5, "string", true), {
      ok: true,
      value: "5",
    });
    assert.deepEqual(coerceResolved(true, "string", true), {
      ok: true,
      value: "true",
    });
    assert.deepEqual(coerceResolved({ a: 1 }, "string", true), {
      ok: false,
      reason: "unconvertible",
    });
  });

  it("booleans", () => {
    assert.deepEqual(coerceResolved(false, "boolean", false), {
      ok: true,
      value: false,
    });
    assert.deepEqual(coerceResolved("true", "boolean", false), {
      ok: false,
      reason: "mismatch",
    });
    assert.deepEqual(coerceResolved("true", "boolean", true), {
      ok: true,
      value: true,
    });
    assert.deepEqual(coerceResolved("yes", "boolean", true), {
      ok: false,
      reason: "unconvertible",
    });
  });

  it("arrays and objects", () => {
    assert.deepEqual(coerceResolved(["x"], "array", false), {
      ok: true,
      value: ["x"],
    });
    assert.deepEqual(coerceResolved('["x"]', "array", false), {
      ok: false,
      reason: "mismatch",
    });
    assert.deepEqual(coerceResolved('["x"]', "array", true), {
      ok: true,
      value: ["x"],
    });
    assert.deepEqual(coerceResolved("{}", "array", true), {
      ok: false,
      reason: "unconvertible",
    });
    assert.deepEqual(coerceResolved({ a: 1 }, "object", false), {
      ok: true,
      value: { a: 1 },
    });
    assert.deepEqual(coerceResolved([1], "object", false), {
      ok: false,
      reason: "mismatch",
    });
    assert.deepEqual(coerceResolved('{"a":1}', "object", true), {
      ok: true,
      value: { a: 1 },
    });
  });

  it("treats null and undefined as empty", () => {
    assert.deepEqual(coerceResolved(null, "string", false), {
      ok: false,
      reason: "empty",
    });
    assert.deepEqual(coerceResolved(undefined, "number", true), {
      ok: false,
      reason: "empty",
    });
  });
});

describe("isEmptyValue", () => {
  it("is true for empty-ish values", () => {
    for (const v of ["", [], {}, null, undefined]) {
      assert.equal(isEmptyValue(v), true, JSON.stringify(v));
    }
  });

  it("is false for everything else", () => {
    for (const v of [0, false, " ", [0], { a: 1 }, new Date(0)]) {
      assert.equal(isEmptyValue(v), false, JSON.stringify(v));
    }
  });
});
