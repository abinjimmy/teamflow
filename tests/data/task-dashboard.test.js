import test from "node:test";
import assert from "node:assert/strict";
import {
  getRecentTaskActivities,
  getTaskSummary
} from "../../js/modules/task-domain.js";

test("task summary includes total and zero counts for every status", () => {
  assert.deepEqual(getTaskSummary([]), {
    total: 0,
    byStatus: {
      "To Do": 0,
      "In Progress": 0,
      Review: 0,
      Done: 0
    }
  });
});

test("task summary counts each saved task status", () => {
  const tasks = [
    { status: "To Do" },
    { status: "In Progress" },
    { status: "In Progress" },
    { status: "Review" },
    { status: "Done" }
  ];
  assert.deepEqual(getTaskSummary(tasks), {
    total: 5,
    byStatus: {
      "To Do": 1,
      "In Progress": 2,
      Review: 1,
      Done: 1
    }
  });
});

test("recent task activities are valid, newest-first, and limited to five", () => {
  const activities = Array.from({ length: 7 }, (_, index) => ({
    id: `a${index}`,
    taskId: `t${index}`,
    action: "task_updated",
    description: `Update ${index}`,
    timestamp: `2026-12-${String(index + 1).padStart(2, "0")}T10:00:00.000Z`
  }));
  activities.push({ id: "invalid" });
  const recent = getRecentTaskActivities(activities);
  assert.equal(recent.length, 5);
  assert.equal(recent[0].id, "a6");
  assert.equal(recent[4].id, "a2");
});
