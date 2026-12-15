import test from "node:test";
import assert from "node:assert/strict";
import {
  getRecentTaskActivities,
  getTaskSummary
} from "../../js/modules/task-domain.js";

test("empty dashboard task data yields zero counts and no activity rows", () => {
  assert.equal(getTaskSummary([]).total, 0);
  assert.deepEqual(getRecentTaskActivities([]), []);
});
