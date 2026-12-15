import test from "node:test";
import assert from "node:assert/strict";
import {
  TASK_ACTIVITY_STORAGE_KEY,
  TASK_STORAGE_KEY,
  loadTaskActivities,
  loadTasks,
  saveTaskActivities,
  saveTasks
} from "../../js/services/task-storage.js";
import { saveArrays } from "../../js/services/storage.js";

function createStorage(entries = {}) {
  const values = new Map(Object.entries(entries));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    }
  };
}

test("task storage helpers use separate task and activity arrays", () => {
  const storage = createStorage();
  assert.equal(TASK_STORAGE_KEY, "teamflow.tasks");
  assert.equal(TASK_ACTIVITY_STORAGE_KEY, "teamflow.task-activities");
  assert.deepEqual(loadTasks(storage), { ok: true, value: [] });
  assert.deepEqual(loadTaskActivities(storage), { ok: true, value: [] });

  const tasks = [{ id: "task-1" }];
  const activities = [{ id: "activity-1" }];
  assert.equal(saveTasks(storage, tasks).ok, true);
  assert.equal(saveTaskActivities(storage, activities).ok, true);
  assert.deepEqual(loadTasks(storage), { ok: true, value: tasks });
  assert.deepEqual(loadTaskActivities(storage), { ok: true, value: activities });
});

test("task storage helpers surface malformed persisted data", () => {
  const storage = createStorage({
    [TASK_STORAGE_KEY]: "{",
    [TASK_ACTIVITY_STORAGE_KEY]: "{}"
  });
  assert.equal(loadTasks(storage).ok, false);
  assert.equal(loadTaskActivities(storage).ok, false);
});

test("saveArrays restores earlier keys when a later write fails", () => {
  const storage = createStorage({ first: '[{"id":"old"}]', second: "[]" });
  const originalSetItem = storage.setItem;
  storage.setItem = (key, value) => {
    if (key === "second") throw new Error("quota exceeded");
    originalSetItem(key, value);
  };

  const result = saveArrays(storage, [
    { key: "first", value: [{ id: "new" }] },
    { key: "second", value: [{ id: "new" }] }
  ]);
  assert.equal(result.ok, false);
  assert.equal(storage.getItem("first"), '[{"id":"old"}]');
});

test("saveArrays reports rollback failure in addition to the original write failure", () => {
  const storage = createStorage({ first: "[]", second: "[]" });
  const originalSetItem = storage.setItem;
  let firstWrites = 0;
  storage.setItem = (key, value) => {
    if (key === "second") throw new Error("quota exceeded");
    firstWrites += 1;
    if (firstWrites > 1) throw new Error("rollback blocked");
    originalSetItem(key, value);
  };

  const result = saveArrays(storage, [
    { key: "first", value: [{ id: "new" }] },
    { key: "second", value: [{ id: "new" }] }
  ]);
  assert.equal(result.ok, false);
  assert.match(result.error, /could not be saved/i);
  assert.match(result.error, /rollback/i);
});
