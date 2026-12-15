import { loadArray, saveArray, saveArrays } from "./storage.js";
import {
  clearIneligibleProjectAssignees,
  clearTaskAssignees,
  removeTasksForProject
} from "../modules/task-domain.js";
import { PROJECT_STORAGE_KEY } from "../modules/project-domain.js";

export const TASK_STORAGE_KEY = "teamflow.tasks";
export const TASK_ACTIVITY_STORAGE_KEY = "teamflow.task-activities";
const MEMBER_STORAGE_KEY = "teamflow.team-members";

export function loadTasks(storage) {
  return loadArray(storage, TASK_STORAGE_KEY);
}

export function loadTaskActivities(storage) {
  return loadArray(storage, TASK_ACTIVITY_STORAGE_KEY);
}

export function saveTasks(storage, tasks) {
  return saveArray(storage, TASK_STORAGE_KEY, tasks);
}

export function saveTaskActivities(storage, activities) {
  return saveArray(storage, TASK_ACTIVITY_STORAGE_KEY, activities);
}

export function saveTaskState(storage, tasks, activities) {
  return saveArrays(storage, [
    { key: TASK_STORAGE_KEY, value: tasks },
    { key: TASK_ACTIVITY_STORAGE_KEY, value: activities }
  ]);
}

function createActivity(taskId, projectId, action, description, timestamp) {
  const id = globalThis.crypto?.randomUUID?.() ||
    `activity-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return { id, taskId, projectId, action, description, timestamp };
}

function activitiesForClearedAssignments(tasks, timestamp) {
  return tasks.map((task) => createActivity(
    task.id,
    task.projectId,
    "assignee_cleared",
    `Assignee was removed from task "${task.title}".`,
    timestamp
  ));
}

function loadTaskArrays(storage) {
  const tasks = loadTasks(storage);
  if (!tasks.ok) return tasks;
  const activities = loadTaskActivities(storage);
  if (!activities.ok) return activities;
  return { ok: true, tasks: tasks.value, activities: activities.value };
}

export function deleteProjectWithTasks(storage, nextProjects, deletedProject) {
  if (!Array.isArray(nextProjects) || !deletedProject?.id) {
    return { ok: false, error: "Project deletion data is invalid." };
  }
  const loaded = loadTaskArrays(storage);
  if (!loaded.ok) return loaded;
  const result = removeTasksForProject(loaded.tasks, deletedProject.id);
  const timestamp = new Date().toISOString();
  const activity = createActivity(
    "",
    deletedProject.id,
    "project_tasks_deleted",
    `Project "${deletedProject.name}" and ${result.removed.length} task${result.removed.length === 1 ? "" : "s"} were removed.`,
    timestamp
  );
  const nextActivities = [...loaded.activities, activity];
  const saved = saveArrays(storage, [
    { key: PROJECT_STORAGE_KEY, value: nextProjects },
    { key: TASK_STORAGE_KEY, value: result.tasks },
    { key: TASK_ACTIVITY_STORAGE_KEY, value: nextActivities }
  ]);
  if (!saved.ok) return saved;
  return {
    ok: true,
    projects: nextProjects,
    tasks: result.tasks,
    activities: nextActivities,
    removedTasks: result.removed.length
  };
}

export function saveProjectWithReconciliation(
  storage,
  nextProjects,
  previousProject,
  nextProject
) {
  if (!Array.isArray(nextProjects) || !previousProject?.id ||
      nextProject?.id !== previousProject.id) {
    return { ok: false, error: "Project update data is invalid." };
  }
  const loaded = loadTaskArrays(storage);
  if (!loaded.ok) return loaded;

  const lateTasks = loaded.tasks.filter((task) =>
    task?.projectId === nextProject.id &&
    typeof task.deadline === "string" &&
    task.deadline &&
    typeof nextProject.deadline === "string" &&
    nextProject.deadline &&
    task.deadline > nextProject.deadline);
  if (lateTasks.length) {
    return {
      ok: false,
      error: `Update the deadline on ${lateTasks.length} task(s) before shortening this project deadline.`
    };
  }

  const timestamp = new Date().toISOString();
  const result = clearIneligibleProjectAssignees(
    loaded.tasks,
    nextProject,
    timestamp
  );
  const nextActivities = [
    ...loaded.activities,
    ...activitiesForClearedAssignments(result.affected, timestamp)
  ];
  const saved = saveArrays(storage, [
    { key: PROJECT_STORAGE_KEY, value: nextProjects },
    { key: TASK_STORAGE_KEY, value: result.tasks },
    { key: TASK_ACTIVITY_STORAGE_KEY, value: nextActivities }
  ]);
  if (!saved.ok) return saved;
  return {
    ok: true,
    projects: nextProjects,
    tasks: result.tasks,
    activities: nextActivities,
    clearedAssignees: result.affected.length
  };
}

export function prepareMemberDeletion(
  storage,
  nextProjects,
  memberId
) {
  if (!Array.isArray(nextProjects) || !memberId) {
    return { ok: false, error: "Member deletion data is invalid." };
  }
  const loaded = loadTaskArrays(storage);
  if (!loaded.ok) return loaded;

  const timestamp = new Date().toISOString();
  const result = clearTaskAssignees(loaded.tasks, memberId, timestamp);
  const nextActivities = [
    ...loaded.activities,
    ...activitiesForClearedAssignments(result.affected, timestamp)
  ];
  return {
    ok: true,
    projects: nextProjects,
    tasks: result.tasks,
    activities: nextActivities,
    clearedAssignees: result.affected.length,
    timestamp
  };
}

export function deleteMemberWithReconciliation(
  storage,
  nextMembers,
  nextProjects,
  memberId
) {
  if (!Array.isArray(nextMembers) || !Array.isArray(nextProjects) || !memberId) {
    return { ok: false, error: "Member deletion data is invalid." };
  }
  const prepared = prepareMemberDeletion(storage, nextProjects, memberId);
  if (!prepared.ok) return prepared;
  const saved = saveArrays(storage, [
    { key: MEMBER_STORAGE_KEY, value: nextMembers },
    { key: PROJECT_STORAGE_KEY, value: prepared.projects },
    { key: TASK_STORAGE_KEY, value: prepared.tasks },
    { key: TASK_ACTIVITY_STORAGE_KEY, value: prepared.activities }
  ]);
  if (!saved.ok) return saved;
  return {
    ok: true,
    members: nextMembers,
    projects: prepared.projects,
    tasks: prepared.tasks,
    activities: prepared.activities,
    clearedAssignees: prepared.clearedAssignees,
    timestamp: prepared.timestamp
  };
}
