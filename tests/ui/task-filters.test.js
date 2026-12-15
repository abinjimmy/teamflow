import test from "node:test";
import assert from "node:assert/strict";
import { filterTasks } from "../../js/modules/task-domain.js";

test("task filter view distinguishes no matches from no saved tasks", () => {
  const tasks = [{ id: "t1", title: "Prepare report", description: "", projectId: "p1", assigneeId: "m1", status: "To Do" }];
  assert.equal(filterTasks(tasks, "unknown").length, 0);
  assert.equal(filterTasks([], "").length, 0);
  assert.notDeepEqual(filterTasks(tasks, "report"), filterTasks([], ""));
});
