import test from "node:test";
import assert from "node:assert/strict";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  canTransitionTaskStatus,
  filterTasks,
  getAllowedTaskStatusTransitions,
  isTaskOverdue,
  normalizeTask,
  normalizeTaskActivity,
  validateTask
} from "../../js/modules/task-domain.js";

const members = [{ id: "m1", name: "Alex" }, { id: "m2", name: "Jamie" }];
const projects = [{
  id: "p1",
  deadline: "2026-12-31",
  memberIds: ["m2"],
  projectManagerId: "m1"
}];
const task = {
  id: "t1",
  title: "  Ship dashboard  ",
  description: "  Build the overview  ",
  projectId: "p1",
  assigneeId: "m2",
  priority: "High",
  deadline: "2026-12-20",
  status: "To Do",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-02T10:00:00.000Z"
};

test("task normalization trims text and preserves valid relationships", () => {
  assert.deepEqual(normalizeTask(task, projects, members), {
    ...task,
    title: "Ship dashboard",
    description: "Build the overview"
  });
});

test("task normalization rejects malformed fields and stale references", () => {
  assert.equal(normalizeTask({ ...task, id: "" }, projects, members), null);
  assert.equal(normalizeTask({ ...task, priority: "Urgent" }, projects, members), null);
  assert.equal(normalizeTask({ ...task, deadline: "2027-01-01" }, projects, members), null);
  assert.equal(normalizeTask({ ...task, projectId: "missing" }, projects, members), null);
  assert.equal(normalizeTask({ ...task, assigneeId: "missing" }, projects, members), null);
  assert.equal(normalizeTask({ ...task, status: "Blocked" }, projects, members), null);
  assert.equal(normalizeTask({ ...task, description: 12 }, projects, members), null);
  assert.equal(normalizeTask({ ...task, assigneeId: 12 }, projects, members), null);
  assert.equal(normalizeTask({ ...task, createdAt: "12/01/2026" }, projects, members), null);
});

test("task enum constants include only supported values", () => {
  assert.deepEqual(TASK_PRIORITIES, ["Low", "Medium", "High"]);
  assert.deepEqual(TASK_STATUSES, ["To Do", "In Progress", "Review", "Done"]);
});

test("activity normalization preserves historical references and rejects invalid records", () => {
  const activity = {
    id: "a1",
    taskId: "deleted-task",
    projectId: "deleted-project",
    action: "task_deleted",
    description: "Task deleted",
    timestamp: "2026-12-02T10:00:00.000Z"
  };
  assert.deepEqual(normalizeTaskActivity(activity), activity);
  assert.equal(normalizeTaskActivity({ ...activity, action: "unknown" }), null);
  assert.equal(normalizeTaskActivity({ ...activity, timestamp: "not-a-date" }), null);
});

test("task validation requires title and an existing project", () => {
  const result = validateTask({ ...task, title: "", projectId: "missing" }, [], projects, members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.projectId);
});

test("task validation enforces assignee eligibility, priority, status, and deadline", () => {
  const result = validateTask({
    ...task,
    assigneeId: "unknown",
    priority: "Urgent",
    status: "Blocked",
    deadline: "2027-01-01"
  }, [], projects, members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.assigneeId);
  assert.ok(result.errors.priority);
  assert.ok(result.errors.status);
  assert.ok(result.errors.deadline);
});

test("task validation rejects values with invalid optional field types", () => {
  const result = validateTask({
    ...task,
    description: 42,
    assigneeId: 7
  }, [], projects, members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.description);
  assert.ok(result.errors.assigneeId);
});

test("task validation accepts assigned members and the project manager and normalizes text", () => {
  const result = validateTask({
    ...task,
    assigneeId: "m1",
    title: "  Prepare release  ",
    description: "  Verify bundle  "
  }, [], projects, members);
  assert.equal(result.ok, true);
  assert.equal(result.value.title, "Prepare release");
  assert.equal(result.value.description, "Verify bundle");
});

test("task validation allows an optional deadline with an undated project", () => {
  const undatedProject = { ...projects[0], deadline: "" };
  const result = validateTask({ ...task, deadline: "" }, [], [undatedProject], members);
  assert.equal(result.ok, true);
  assert.equal(result.value.deadline, "");
});

test("task statuses follow the approved transition graph", () => {
  assert.equal(canTransitionTaskStatus("To Do", "In Progress"), true);
  assert.equal(canTransitionTaskStatus("In Progress", "Review"), true);
  assert.equal(canTransitionTaskStatus("Review", "In Progress"), true);
  assert.equal(canTransitionTaskStatus("Review", "Done"), true);
  assert.equal(canTransitionTaskStatus("To Do", "Review"), false);
  assert.equal(canTransitionTaskStatus("In Progress", "Done"), false);
  assert.equal(canTransitionTaskStatus("Done", "To Do"), false);
  assert.equal(canTransitionTaskStatus("Done", "Done"), true);
  assert.deepEqual(getAllowedTaskStatusTransitions("Done"), []);
});

test("editing rejects a disallowed status transition but accepts an unchanged Done status", () => {
  const existing = { ...task, status: "To Do" };
  const rejected = validateTask({ ...existing, status: "Review" }, [existing], projects, members, "t1");
  assert.equal(rejected.ok, false);
  assert.ok(rejected.errors.status);

  const doneTask = { ...task, status: "Done" };
  const accepted = validateTask(doneTask, [doneTask], projects, members, "t1");
  assert.equal(accepted.ok, true);
});

test("overdue comparison uses local calendar dates and incomplete status", () => {
  const today = "2026-12-14";
  assert.equal(isTaskOverdue({ deadline: "2026-12-13", status: "To Do" }, today), true);
  assert.equal(isTaskOverdue({ deadline: today, status: "In Progress" }, today), false);
  assert.equal(isTaskOverdue({ deadline: "2026-12-15", status: "Review" }, today), false);
  assert.equal(isTaskOverdue({ deadline: "", status: "To Do" }, today), false);
  assert.equal(isTaskOverdue({ deadline: "2026-12-13", status: "Done" }, today), false);
  assert.equal(isTaskOverdue({ deadline: "2026-02-31", status: "To Do" }, today), false);
});

test("task search and project, assignee, and status filters are combined", () => {
  const tasks = [
    { id: "1", title: "Website launch", description: "Marketing pages", projectId: "p1", assigneeId: "m1", status: "In Progress" },
    { id: "2", title: "Mobile app", description: "Website integration", projectId: "p2", assigneeId: "m2", status: "Review" },
    { id: "3", title: "API work", description: "Endpoints", projectId: "p1", assigneeId: "", status: "To Do" }
  ];
  assert.deepEqual(filterTasks(tasks, "MARKETING").map((item) => item.id), ["1"]);
  assert.deepEqual(filterTasks(tasks, "website", {
    projectId: "p2",
    assigneeId: "m2",
    status: "Review"
  }).map((item) => item.id), ["2"]);
  assert.deepEqual(filterTasks(tasks, "", {
    projectId: "p1",
    assigneeId: "m2",
    status: "All"
  }), []);
});
