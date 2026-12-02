const test = require("node:test");
const assert = require("node:assert/strict");

test("intentional failure for CI gate demonstration", () => {
  assert.fail("Intentional failure: this test demonstrates the CI gate.");
});
