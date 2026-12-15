import test from "node:test";
import assert from "node:assert/strict";
import { isTaskOverdue } from "../../js/modules/task-domain.js";

test("overdue presentation is limited to past-due incomplete tasks", () => {
  const today = "2026-12-14";
  const overdueTask = { deadline: "2026-12-13", status: "Review" };
  const completedTask = { deadline: "2026-12-13", status: "Done" };
  assert.equal(isTaskOverdue(overdueTask, today), true);
  assert.equal(isTaskOverdue(completedTask, today), false);
});
