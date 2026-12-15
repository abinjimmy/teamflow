import { el, emptyState, fallbackState, replaceChildren } from "../utils/render.js";
import { loadArray } from "../services/storage.js";
import { normalizeProject as normalizeSavedProject, getProjectSummary, PROJECT_STORAGE_KEY } from "./project-domain.js";
import { normalizeMember } from "./team-member-domain.js";
import { loadTaskActivities, loadTasks } from "../services/task-storage.js";
import {
  getRecentTaskActivities,
  getTaskSummary,
  normalizeTask,
  normalizeTaskActivity
} from "./task-domain.js";
import {
  canAccessDestination,
  filterProjectsForPrincipal,
  filterTasksForPrincipal
} from "./auth-domain.js";

function formatStatus(value) {
  return value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function renderProjectSummaries(container, projects) {
  const summary = getProjectSummary(projects);
  const cards = [
    ["Total", summary.total],
    ["Planned", summary.planned],
    ["Active", summary.active],
    ["Completed", summary.completed]
  ].map(([label, count]) => {
    const card = el("article", "summary-card card");
    card.append(el("small", "", "Projects"), el("strong", "", String(count)),
      el("span", "", label));
    return card;
  });
  replaceChildren(container, ...cards);
}

function renderTaskSummaries(container, summary) {
  if (!summary) {
    replaceChildren(container, fallbackState("Task summary"));
    return;
  }
  const cards = [["Total", summary.total],
    ...Object.entries(summary.byStatus)].map(([label, count]) => {
    const card = el("article", "summary-card card");
    card.append(el("small", "", "Tasks"));
    card.append(el("strong", "", String(count)));
    card.append(el("span", "", label));
    return card;
  });
  replaceChildren(container, ...cards);
}

function renderProjectList(container, projects) {
  if (!projects.length) {
    replaceChildren(container, emptyState("recent projects"));
    return;
  }
  const list = el("ul", "record-list");
  projects.slice(0, 5).forEach((project) => {
    const row = el("li", "record-row");
    row.append(el("strong", "", project.name));
    row.append(el("span", "", formatStatus(project.status)));
    list.append(row);
  });
  replaceChildren(container, list);
}

function renderActivityList(container, activities) {
  if (!activities) {
    replaceChildren(container, fallbackState("Recent activities"));
    return;
  }
  if (!activities.length) {
    replaceChildren(container, emptyState("recent activities"));
    return;
  }
  const list = el("ul", "record-list");
  activities.forEach((activity) => {
    const row = el("li", "record-row");
    const date = new Date(activity.timestamp).toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
    row.append(el("strong", "", activity.description));
    row.append(el("span", "", date));
    list.append(row);
  });
  replaceChildren(container, list);
}

export function renderDashboard(container, principal, statusMessage = "") {
  if (!principal || !canAccessDestination(principal, "dashboard")) {
    const denied = el("div", "member-message error", "Sign in to view the dashboard.");
    denied.setAttribute("role", "alert");
    replaceChildren(container, denied);
    return;
  }
  const heading = el("div", "page-heading");
  const headingCopy = el("div");
  headingCopy.append(el("h1", "", "Dashboard"));
  headingCopy.append(el("p", "", "A clear overview of projects and work."));
  heading.append(headingCopy);

  const projectLoaded = loadArray(window.localStorage, PROJECT_STORAGE_KEY);
  const memberLoaded = loadArray(window.localStorage, "teamflow.team-members");
  const members = memberLoaded.ok
    ? memberLoaded.value.map(normalizeMember).filter(Boolean)
    : [];
  const allProjects = projectLoaded.ok
    ? projectLoaded.value.map((project) => normalizeSavedProject(project, members)).filter(Boolean)
    : [];
  const savedProjects = filterProjectsForPrincipal(principal, allProjects);
  const projectSummary = el("section", "summary-grid");
  renderProjectSummaries(projectSummary, savedProjects);

  const taskLoaded = loadTasks(window.localStorage);
  const activitiesLoaded = loadTaskActivities(window.localStorage);
  const allTasks = taskLoaded.ok
    ? taskLoaded.value.map((task) => normalizeTask(task, allProjects, members)).filter(Boolean)
    : [];
  const scopedTasks = filterTasksForPrincipal(principal, allTasks, allProjects);
  const tasks = principal.account.role === "Team Member"
    ? scopedTasks.filter((task) => task.assigneeId === principal.account.memberId)
    : scopedTasks;
  const taskActivities = activitiesLoaded.ok
    ? activitiesLoaded.value.map(normalizeTaskActivity).filter(Boolean)
    : [];
  const taskSummaryValue = taskLoaded.ok ? getTaskSummary(tasks) : null;
  const visibleTaskIds = new Set(tasks.map((task) => task.id));
  const visibleProjectIds = new Set(savedProjects.map((project) => project.id));
  const recentTaskActivities = activitiesLoaded.ok
    ? getRecentTaskActivities(taskActivities).filter((activity) =>
        activity.taskId
          ? visibleTaskIds.has(activity.taskId)
          : principal.account.role === "Admin" || visibleProjectIds.has(activity.projectId))
    : null;

  const taskSummary = el("section", "summary-grid");
  renderTaskSummaries(taskSummary, taskSummaryValue);
  const taskWarnings = [];
  if (taskLoaded.ok && allTasks.length !== taskLoaded.value.length) {
    taskWarnings.push("Some saved tasks were invalid and were excluded from dashboard counts.");
  }
  if (!taskLoaded.ok) taskWarnings.push(taskLoaded.error);
  if (activitiesLoaded.ok && taskActivities.length !== activitiesLoaded.value.length) {
    taskWarnings.push("Some saved task activities were invalid and could not be displayed.");
  }
  if (!activitiesLoaded.ok) taskWarnings.push(activitiesLoaded.error);
  const taskFeedback = el("div", "task-dashboard-feedback");
  if (taskWarnings.length) {
    const warning = el("div", "member-message error", taskWarnings.join(" "));
    warning.setAttribute("role", "alert");
    taskFeedback.append(warning);
  }

  const lists = el("section", "dashboard-lists");
  const projectCard = el("article", "list-card");
  projectCard.append(el("h2", "", "Recent Projects"));
  const projectBody = el("div");
  const recentProjects = getProjectSummary(savedProjects).recent;
  renderProjectList(projectBody, recentProjects);
  projectCard.append(projectBody);

  const activityCard = el("article", "list-card");
  activityCard.append(el("h2", "", "Recent Activities"));
  const activityBody = el("div");
  renderActivityList(activityBody, recentTaskActivities);
  activityCard.append(activityBody);
  lists.append(projectCard, activityCard);

  const status = statusMessage ? el("div", "member-message success", statusMessage) : null;
  if (status) status.setAttribute("role", "status");
  replaceChildren(container, heading, ...(status ? [status] : []),
    taskFeedback, projectSummary, taskSummary, lists);
}
