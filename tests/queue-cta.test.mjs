// Publishing queue: row state → call to action. Run: npm test (Node's built-in runner; it strips TypeScript types itself).
import assert from "node:assert/strict";
import { test } from "node:test";
import { failure, postUrl, rowCta } from "../src/lib/queue-cta.ts";

const row = (over = {}) => ({ state: "waiting", locked: false, preview: false, sends: [{ status: "queued", post_url: null, error: null }], ...over });

test("scheduled posts need no action: the queue posts them by itself", () => {
  assert.equal(rowCta(row()), "none");
  assert.equal(rowCta(row({ state: "paused" })), "none");
});

test("posted → View post, opening the live post", () => {
  const r = row({ state: "posted", locked: true, sends: [{ status: "published", post_url: "https://www.facebook.com/1_2", error: null }] });
  assert.equal(rowCta(r), "view");
  assert.equal(postUrl(r), "https://www.facebook.com/1_2");
  assert.equal(rowCta({ ...r, sends: [{ status: "published", post_url: null, error: null }] }), "none");   // no link returned
});

test("failed → Retry, with the error for the tooltip", () => {
  const r = row({ state: "failed", locked: true, sends: [{ status: "failed", post_url: null, error: "Access was withdrawn" }] });
  assert.equal(rowCta(r), "retry");
  assert.equal(failure(r), "Access was withdrawn");
});

test("going out keeps the existing label; preview rows have no button", () => {
  assert.equal(rowCta(row({ state: "posting", locked: true })), "going");
  assert.equal(rowCta(row({ locked: true })), "going");
  assert.equal(rowCta(row({ preview: true })), "none");
});
