import assert from "node:assert/strict";
import test from "node:test";
import { parseProofArgs } from "../scripts/proof";

test("proof capture validates slug, name, URL scheme and flags", () => {
  const ok = parseProofArgs(["outlook-outage", "headline", "https://example.com/a", "--text", "80 servers", "--pad", "30"]);
  assert.equal(ok.slug, "outlook-outage");
  assert.equal(ok.text, "80 servers");
  assert.equal(ok.pad, 30);
  assert.equal(ok.width, 1280);
  assert.throws(() => parseProofArgs(["Bad Slug", "x", "https://example.com"]));
  assert.throws(() => parseProofArgs(["a", "b", "javascript:alert(1)"]), /http\(s\) and file/);
  assert.throws(() => parseProofArgs(["a", "b", "https://example.com", "--text", "x", "--selector", "h1"]), /not both/);
  assert.throws(() => parseProofArgs(["a", "b", "https://example.com", "--depth", "2"]), /Unknown flag/);
  assert.throws(() => parseProofArgs(["a", "b", "https://example.com", "--text"]), /Missing value/);
  assert.throws(() => parseProofArgs(["a", "b"]), /Usage/);
});
