export const TASK_PRIORITIES = ["Low", "Medium", "High"];
export const TASK_STATUSES = ["To Do", "In Progress", "Review", "Done"];
export const TASK_ACTIVITY_ACTIONS = [
  "task_created",
  "task_updated",
  "status_changed",
  "task_deleted",
  "assignee_cleared",
  "project_tasks_deleted"
];
const TASK_STATUS_TRANSITIONS = {
  "To Do": ["In Progress"],
  "In Progress": ["Review"],
  "Review": ["In Progress", "Done"],
  Done: []
};

function isValidDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function validTimestamp(value) {
  return typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) &&
    !Number.isNaN(Date.parse(value));
}

export function normalizeTask(task, projects = [], members = []) {
  if (!task || typeof task !== "object" || Array.isArray(task) ||
      !Array.isArray(projects) || !Array.isArray(members)) return null;
  if (task.description !== undefined && typeof task.description !== "string") return null;
  if (task.assigneeId !== undefined && typeof task.assigneeId !== "string") return null;

  const id = typeof task.id === "string" ? task.id.trim() : "";
  const title = typeof task.title === "string" ? task.title.trim() : "";
  const projectId = typeof task.projectId === "string" ? task.projectId.trim() : "";
  const assigneeId = typeof task.assigneeId === "string" ? task.assigneeId.trim() : "";
  const description = typeof task.description === "string" ? task.description.trim() : "";
  const deadline = typeof task.deadline === "string" ? task.deadline.trim() : "";
  const project = projects.find((item) => item.id === projectId);

  if (!id || !title || !project || !TASK_PRIORITIES.includes(task.priority) ||
      !TASK_STATUSES.includes(task.status) || !validTimestamp(task.createdAt) ||
      !validTimestamp(task.updatedAt)) {
    return null;
  }
  if (task.deadline !== undefined && task.deadline !== "" && !isValidDateOnly(deadline)) {
    return null;
  }
  if (deadline && project.deadline && deadline > project.deadline) return null;
  if (assigneeId && (!members.some((member) => member.id === assigneeId) ||
      !(project.memberIds || []).includes(assigneeId) &&
      project.projectManagerId !== assigneeId)) {
    return null;
  }

  return {
    id,
    title,
    description,
    projectId,
    assigneeId,
    priority: task.priority,
    deadline,
    status: task.status,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt
  };
}

export function normalizeTaskActivity(activity) {
  if (!activity || typeof activity !== "object" || Array.isArray(activity)) return null;
  const id = typeof activity.id === "string" ? activity.id.trim() : "";
  const taskId = activity.taskId === undefined || activity.taskId === ""
    ? ""
    : typeof activity.taskId === "string" ? activity.taskId.trim() : null;
  const projectId = activity.projectId === undefined || activity.projectId === ""
    ? ""
    : typeof activity.projectId === "string" ? activity.projectId.trim() : null;
  const description = typeof activity.description === "string"
    ? activity.description.trim()
    : "";
  if (!id || taskId === null || projectId === null || !description ||
      !TASK_ACTIVITY_ACTIONS.includes(activity.action) ||
      !validTimestamp(activity.timestamp)) {
    return null;
  }
  return {
    id,
    taskId,
    projectId,
    action: activity.action,
    description,
    timestamp: activity.timestamp
  };
}

export function getAllowedTaskStatusTransitions(status) {
  return TASK_STATUS_TRANSITIONS[status] || [];
}

export function canTransitionTaskStatus(currentStatus, nextStatus) {
  return TASK_STATUSES.includes(currentStatus) &&
    TASK_STATUSES.includes(nextStatus) &&
    (currentStatus === nextStatus ||
      getAllowedTaskStatusTransitions(currentStatus).includes(nextStatus));
}

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isTaskOverdue(task, today = getLocalDateString()) {
  return Boolean(task && TASK_STATUSES.includes(task.status) &&
    task.status !== "Done" && isValidDateOnly(task.deadline) &&
    isValidDateOnly(today) && task.deadline < today);
}

export function getTaskSummary(tasks) {
  const byStatus = Object.fromEntries(TASK_STATUSES.map((status) => [status, 0]));
  tasks.forEach((task) => {
    if (Object.hasOwn(byStatus, task.status)) byStatus[task.status] += 1;
  });
  return { total: tasks.length, byStatus };
}

export function getRecentTaskActivities(activities, limit = 5) {
  const count = Number.isInteger(limit) && limit >= 0 ? limit : 5;
  return activities
    .map(normalizeTaskActivity)
    .filter(Boolean)
    .sort((left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp))
    .slice(0, count);
}

export function removeTasksForProject(tasks, projectId) {
  const removed = tasks.filter((task) => task?.projectId === projectId);
  return {
    tasks: tasks.filter((task) => task?.projectId !== projectId),
    removed
  };
}

export function clearTaskAssignees(tasks, memberId, timestamp) {
  const affected = [];
  const nextTasks = tasks.map((task) => {
    if (!task || task.assigneeId !== memberId) return task;
    const updated = { ...task, assigneeId: "", updatedAt: timestamp };
    affected.push(updated);
    return updated;
  });
  return { tasks: nextTasks, affected };
}

export function clearIneligibleProjectAssignees(tasks, project, timestamp) {
  const eligibleIds = new Set([
    ...(Array.isArray(project.memberIds) ? project.memberIds : []),
    ...(project.projectManagerId ? [project.projectManagerId] : [])
  ]);
  const affected = [];
  const nextTasks = tasks.map((task) => {
    if (!task || task.projectId !== project.id || !task.assigneeId ||
        eligibleIds.has(task.assigneeId)) {
      return task;
    }
    const updated = { ...task, assigneeId: "", updatedAt: timestamp };
    affected.push(updated);
    return updated;
  });
  return { tasks: nextTasks, affected };
}

export function filterTasks(tasks, searchText = "", filters = {}) {
  const query = typeof searchText === "string" ? searchText.trim().toLowerCase() : "";
  const projectId = filters.projectId || "";
  const assigneeId = filters.assigneeId || "";
  const status = filters.status || "";
  return tasks.filter((task) => {
    const matchesText = !query ||
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query);
    return matchesText &&
      (!projectId || task.projectId === projectId) &&
      (!assigneeId || task.assigneeId === assigneeId) &&
      (!status || task.status === status);
  });
}

export function validateTask(candidate, tasks, projects, members, editingId = null) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    return { ok: false, errors: { form: "Enter valid task details." } };
  }
  if (![tasks, projects, members].every(Array.isArray)) {
    return { ok: false, errors: { form: "Task, project, and member data must be valid lists." } };
  }
  const errors = {};
  const title = typeof candidate?.title === "string" ? candidate.title.trim() : "";
  const description = typeof candidate?.description === "string"
    ? candidate.description.trim()
    : "";
  const projectId = typeof candidate?.projectId === "string"
    ? candidate.projectId.trim()
    : "";
  const assigneeId = typeof candidate?.assigneeId === "string"
    ? candidate.assigneeId.trim()
    : "";
  const deadline = typeof candidate?.deadline === "string"
    ? candidate.deadline.trim()
    : "";
  const project = projects.find((item) => item.id === projectId);

  if (typeof candidate.id !== "string" || !candidate.id.trim()) {
    errors.id = "Task ID is required.";
  } else if (tasks.some((task) => task.id === candidate.id && task.id !== editingId)) {
    errors.id = "This task record already exists.";
  }
  if (!title) errors.title = "Title is required.";
  if (candidate.description !== undefined && typeof candidate.description !== "string") {
    errors.description = "Enter a valid description.";
  }
  if (!projectId || !project) errors.projectId = "Select an existing project.";
  if (candidate.assigneeId !== undefined && typeof candidate.assigneeId !== "string") {
    errors.assigneeId = "Select a valid member.";
  }
  if (assigneeId && (!project ||
      !members.some((member) => member.id === assigneeId) ||
      !(project.memberIds || []).includes(assigneeId) &&
      project.projectManagerId !== assigneeId)) {
    errors.assigneeId = "Select a member assigned to this project.";
  }
  if (!TASK_PRIORITIES.includes(candidate.priority)) {
    errors.priority = "Select a valid priority.";
  }
  if (!TASK_STATUSES.includes(candidate.status)) {
    errors.status = "Select a valid task status.";
  }
  if (candidate.deadline !== undefined && candidate.deadline !== "" &&
      !isValidDateOnly(deadline)) {
    errors.deadline = "Enter a valid deadline.";
  } else if (deadline && project?.deadline && deadline > project.deadline) {
    errors.deadline = "Task deadline cannot be after the project deadline.";
  }
  if (!validTimestamp(candidate.createdAt)) {
    errors.createdAt = "Task creation time is invalid.";
  }
  if (!validTimestamp(candidate.updatedAt)) {
    errors.updatedAt = "Task update time is invalid.";
  }
  const existing = editingId ? tasks.find((task) => task.id === editingId) : null;
  if (editingId && !existing) errors.id = "This task no longer exists.";
  if (existing && candidate.status !== existing.status &&
      !canTransitionTaskStatus(existing.status, candidate.status)) {
    errors.status = "This task cannot move to the selected status.";
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const value = normalizeTask({
    ...candidate,
    id: editingId || candidate.id.trim(),
    title,
    description,
    projectId,
    assigneeId,
    deadline,
    createdAt: existing?.createdAt || candidate.createdAt,
    updatedAt: candidate.updatedAt
  }, projects, members);
  if (!value) {
    return { ok: false, errors: { form: "Task details do not match an existing project or member." } };
  }
  return { ok: true, value };
}
