import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveValue } from "./resolve";
import { isTemplate, parseRawPath } from "./template";

const ctx = {
  webhook: {
    body: {
      amount: 42,
      ok: true,
      tags: ["a", "b"],
      note: "Tom & Jerry's <b>",
      "first name": "Ada",
    },
    empty: "",
  },
};

describe("resolveValue", () => {
  it("returns typed values for a single raw path", () => {
    assert.equal(resolveValue("{{webhook.body.amount}}", ctx), 42);
    assert.equal(resolveValue("  {{ webhook.body.ok }} ", ctx), true);
    assert.deepEqual(resolveValue("{{webhook.body.tags}}", ctx), ["a", "b"]);
    assert.equal(resolveValue("{{webhook.empty}}", ctx), "");
  });

  it("supports numeric and bracket segments", () => {
    assert.equal(resolveValue("{{webhook.body.tags.0}}", ctx), "a");
    assert.equal(resolveValue("{{webhook.body.tags.[1]}}", ctx), "b");
    assert.equal(resolveValue("{{webhook.body.[first name]}}", ctx), "Ada");
  });

  it("does not HTML-escape", () => {
    assert.equal(
      resolveValue("{{webhook.body.note}}", ctx),
      "Tom & Jerry's <b>",
    );
    assert.equal(
      resolveValue(
        "Total: {{webhook.body.amount}} & {{webhook.body.note}}",
        ctx,
      ),
      "Total: 42 & Tom & Jerry's <b>",
    );
  });

  it("treats a leading this segment as the current context", () => {
    assert.equal(resolveValue("{{this.x}}", { x: "a" }), "a");
    assert.equal(resolveValue("{{this.a.b}}", { a: { b: 1 } }), 1);
  });

  it("supports the json helper", () => {
    const out = resolveValue("{{json webhook.body.tags}}", ctx);
    assert.equal(typeof out, "string");
    assert.deepEqual(JSON.parse(out as string), ["a", "b"]);
  });

  it("returns undefined for missing paths", () => {
    assert.equal(resolveValue("{{webhook.missing.deep}}", ctx), undefined);
  });

  it("blocks prototype access", () => {
    assert.equal(resolveValue("{{constructor}}", ctx), undefined);
    assert.equal(resolveValue("{{webhook.__proto__}}", ctx), undefined);
    assert.equal(
      resolveValue("{{webhook.body.tags.prototype}}", ctx),
      undefined,
    );
  });

  it("passes plain text through", () => {
    assert.equal(resolveValue("plain text", ctx), "plain text");
  });
});

describe("template helpers", () => {
  it("isTemplate", () => {
    assert.equal(isTemplate("plain"), false);
    assert.equal(isTemplate("x {{a}}"), true);
  });

  it("parseRawPath", () => {
    assert.deepEqual(parseRawPath("{{ a.[b c].0 }}"), ["a", "b c", "0"]);
    assert.equal(parseRawPath("x {{a}}"), undefined);
    assert.deepEqual(parseRawPath("{{this.a.b}}"), ["a", "b"]);
  });
});
