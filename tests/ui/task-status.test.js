import test from "node:test";
import assert from "node:assert/strict";
import {
  TASK_ACTIVITY_STORAGE_KEY,
  TASK_STORAGE_KEY,
  saveTaskState
} from "../../js/services/task-storage.js";

function createStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}

test("status update persists task and corresponding activity together", () => {
  const storage = createStorage();
  const task = { id: "t1", projectId: "p1", status: "To Do" };
  const activity = {
    id: "a1",
    taskId: "t1",
    projectId: "p1",
    action: "status_changed",
    description: 'Task "Review plan" status changed from To Do to In Progress.',
    timestamp: "2026-12-14T10:00:00.000Z"
  };
  assert.equal(saveTaskState(storage, [{ ...task, status: "In Progress" }], [activity]).ok, true);
  assert.equal(JSON.parse(storage.getItem(TASK_STORAGE_KEY))[0].status, "In Progress");
  assert.equal(JSON.parse(storage.getItem(TASK_ACTIVITY_STORAGE_KEY))[0].action, "status_changed");
});
