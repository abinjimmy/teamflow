import test from "node:test";
import assert from "node:assert/strict";
import {
  loadTasks,
  saveTaskState,
  TASK_ACTIVITY_STORAGE_KEY,
  TASK_STORAGE_KEY
} from "../../js/services/task-storage.js";

function createStorage() {
  const values = new Map();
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

test("task create, edit, and delete state persists with activity history", () => {
  const storage = createStorage();
  const task = { id: "t1", title: "First" };
  const created = [{ id: "a1", taskId: "t1", action: "task_created" }];
  assert.equal(saveTaskState(storage, [task], created).ok, true);

  const edited = { ...task, title: "Updated" };
  const updated = [...created, { id: "a2", taskId: "t1", action: "task_updated" }];
  assert.equal(saveTaskState(storage, [edited], updated).ok, true);
  assert.deepEqual(loadTasks(storage).value, [edited]);

  const deleted = [...updated, { id: "a3", taskId: "t1", action: "task_deleted" }];
  assert.equal(saveTaskState(storage, [], deleted).ok, true);
  assert.deepEqual(loadTasks(storage).value, []);
  assert.equal(JSON.parse(storage.getItem(TASK_ACTIVITY_STORAGE_KEY)).length, 3);
  assert.equal(JSON.parse(storage.getItem(TASK_STORAGE_KEY)).length, 0);
});

test("task state remains unchanged when activity persistence fails", () => {
  const storage = createStorage();
  const originalSetItem = storage.setItem;
  storage.setItem = (key, value) => {
    if (key === TASK_ACTIVITY_STORAGE_KEY) throw new Error("storage full");
    originalSetItem(key, value);
  };
  const result = saveTaskState(storage, [{ id: "t1" }], [{ id: "a1" }]);
  assert.equal(result.ok, false);
  assert.equal(storage.getItem(TASK_STORAGE_KEY), null);
});
