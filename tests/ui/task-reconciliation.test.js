import test from "node:test";
import assert from "node:assert/strict";
import {
  deleteProjectWithTasks,
  deleteMemberWithReconciliation
} from "../../js/services/task-storage.js";
import { TASK_ACTIVITY_STORAGE_KEY, TASK_STORAGE_KEY } from "../../js/services/task-storage.js";

function createStorage(values) {
  const stored = new Map(Object.entries(values)
    .map(([key, value]) => [key, JSON.stringify(value)]));
  return {
    getItem(key) {
      return stored.get(key) ?? null;
    },
    setItem(key, value) {
      stored.set(key, value);
    },
    removeItem(key) {
      stored.delete(key);
    }
  };
}

test("project deletion with no tasks still preserves an explanatory activity", () => {
  const storage = createStorage({
    [TASK_STORAGE_KEY]: [],
    [TASK_ACTIVITY_STORAGE_KEY]: []
  });
  const result = deleteProjectWithTasks(storage, [], { id: "p1", name: "Website" });
  assert.equal(result.ok, true);
  const activity = JSON.parse(storage.getItem(TASK_ACTIVITY_STORAGE_KEY))[0];
  assert.equal(activity.action, "project_tasks_deleted");
  assert.match(activity.description, /0 tasks/i);
});

test("member reconciliation keeps unrelated task work intact", () => {
  const storage = createStorage({
    [TASK_STORAGE_KEY]: [
      { id: "t1", projectId: "p1", assigneeId: "m1" },
      { id: "t2", projectId: "p2", assigneeId: "m2" }
    ],
    [TASK_ACTIVITY_STORAGE_KEY]: []
  });
  const result = deleteMemberWithReconciliation(storage, [], [], "m1");
  assert.equal(result.ok, true);
  const tasks = JSON.parse(storage.getItem(TASK_STORAGE_KEY));
  assert.equal(tasks[0].assigneeId, "");
  assert.equal(tasks[1].assigneeId, "m2");
});
