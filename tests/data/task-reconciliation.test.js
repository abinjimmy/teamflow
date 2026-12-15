import test from "node:test";
import assert from "node:assert/strict";
import {
  deleteMemberWithReconciliation,
  deleteProjectWithTasks,
  saveProjectWithReconciliation
} from "../../js/services/task-storage.js";
import { TASK_ACTIVITY_STORAGE_KEY, TASK_STORAGE_KEY } from "../../js/services/task-storage.js";
import { PROJECT_STORAGE_KEY } from "../../js/modules/project-domain.js";

const initialProject = {
  id: "p1",
  name: "Website",
  deadline: "2026-12-31",
  memberIds: ["m1", "m2"],
  projectManagerId: "m1"
};
const task = (id, projectId, assigneeId, deadline = "") => ({
  id,
  title: id,
  description: "",
  projectId,
  assigneeId,
  priority: "Medium",
  deadline,
  status: "To Do",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z"
});

function createStorage(values = {}) {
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

function read(storage, key) {
  return JSON.parse(storage.getItem(key));
}

test("project deletion removes its tasks and appends one cleanup activity", () => {
  const storage = createStorage({
    [PROJECT_STORAGE_KEY]: [initialProject, { ...initialProject, id: "p2", name: "Other" }],
    [TASK_STORAGE_KEY]: [task("t1", "p1", "m1"), task("t2", "p2", "m2")],
    [TASK_ACTIVITY_STORAGE_KEY]: []
  });
  const result = deleteProjectWithTasks(
    storage,
    [{ ...initialProject, id: "p2", name: "Other" }],
    initialProject
  );
  assert.equal(result.ok, true);
  assert.deepEqual(read(storage, TASK_STORAGE_KEY).map((item) => item.id), ["t2"]);
  const activities = read(storage, TASK_ACTIVITY_STORAGE_KEY);
  assert.equal(activities.length, 1);
  assert.equal(activities[0].action, "project_tasks_deleted");
  assert.match(activities[0].description, /1 task/i);
});

test("member deletion clears assigned task references and records each affected task", () => {
  const storage = createStorage({
    [TASK_STORAGE_KEY]: [task("t1", "p1", "m1"), task("t2", "p1", "m2")],
    [TASK_ACTIVITY_STORAGE_KEY]: []
  });
  const nextProject = { ...initialProject, memberIds: ["m2"], projectManagerId: "" };
  const result = deleteMemberWithReconciliation(
    storage,
    [{ id: "m2", name: "Jamie" }],
    [nextProject],
    "m1"
  );
  assert.equal(result.ok, true);
  assert.equal(read(storage, TASK_STORAGE_KEY)[0].assigneeId, "");
  assert.equal(read(storage, TASK_STORAGE_KEY)[0].updatedAt, result.timestamp);
  assert.equal(read(storage, TASK_STORAGE_KEY)[1].assigneeId, "m2");
  assert.equal(read(storage, TASK_ACTIVITY_STORAGE_KEY)[0].action, "assignee_cleared");
});

test("project membership changes unassign ineligible members and deadline changes protect tasks", () => {
  const storage = createStorage({
    [TASK_STORAGE_KEY]: [task("t1", "p1", "m1", "2026-12-20")],
    [TASK_ACTIVITY_STORAGE_KEY]: []
  });
  const nextProject = { ...initialProject, memberIds: ["m2"], projectManagerId: "" };
  const updated = saveProjectWithReconciliation(
    storage,
    [nextProject],
    initialProject,
    nextProject
  );
  assert.equal(updated.ok, true);
  assert.equal(read(storage, TASK_STORAGE_KEY)[0].assigneeId, "");
  assert.equal(read(storage, TASK_ACTIVITY_STORAGE_KEY)[0].action, "assignee_cleared");

  const deadlineProject = { ...nextProject, deadline: "2026-12-10" };
  const blocked = saveProjectWithReconciliation(
    storage,
    [deadlineProject],
    nextProject,
    deadlineProject
  );
  assert.equal(blocked.ok, false);
  assert.match(blocked.error, /deadline/i);
  assert.equal(read(storage, PROJECT_STORAGE_KEY)[0].deadline, nextProject.deadline);
});
