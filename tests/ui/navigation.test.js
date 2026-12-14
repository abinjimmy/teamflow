import test from "node:test";
import assert from "node:assert/strict";
import { destinations } from "../../js/data/sample-data.js";

test("navigation contract contains every approved destination", () => {
  assert.deepEqual(destinations, [
    "dashboard",
    "projects",
    "tasks",
    "team-members",
    "reports",
    "settings"
  ]);
});
