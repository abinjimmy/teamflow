import { el, emptyState, fallbackState, replaceChildren } from "../utils/render.js";
import {
  normalizeProject,
  normalizeTaskSummary,
  normalizeActivity
} from "../data/sample-data.js";

function formatStatus(value) {
  return value.replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function renderProjectSummaries(container, projects) {
  if (!Array.isArray(projects)) {
    replaceChildren(container, fallbackState("Project summary"));
    return;
  }
  const validProjects = projects.map(normalizeProject).filter(Boolean);
  if (!validProjects.length) {
    replaceChildren(container, emptyState("projects"));
    return;
  }
  const cards = validProjects.map((project) => {
    const card = el("article", "summary-card card");
    card.append(el("small", "", "Project"));
    card.append(el("strong", "", project.completionPercent + "%"));
    const name = el("span", "", project.name);
    const statusRow = el("div", "status-row");
    statusRow.append(el("span", "status-dot"));
    statusRow.append(el("span", "", formatStatus(project.status)));
    card.append(name, statusRow);
    return card;
  });
  replaceChildren(container, ...cards);
}

function renderTaskSummaries(container, tasks) {
  if (!Array.isArray(tasks)) {
    replaceChildren(container, fallbackState("Task summary"));
    return;
  }
  const validTasks = tasks.map(normalizeTaskSummary).filter(Boolean);
  if (!validTasks.length) {
    replaceChildren(container, emptyState("tasks"));
    return;
  }
  const cards = validTasks.map((task) => {
    const card = el("article", "summary-card card");
    card.append(el("small", "", task.status || "Task"));
    card.append(el("strong", "", String(task.count)));
    card.append(el("span", "", task.label));
    return card;
  });
  replaceChildren(container, ...cards);
}

function renderProjectList(container, projects) {
  if (!Array.isArray(projects)) {
    replaceChildren(container, fallbackState("Recent projects"));
    return;
  }
  const validProjects = projects.map(normalizeProject).filter(Boolean);
  if (!validProjects.length) {
    replaceChildren(container, emptyState("recent projects"));
    return;
  }
  const list = el("ul", "record-list");
  validProjects.slice(0, 5).forEach((project) => {
    const row = el("li", "record-row");
    row.append(el("strong", "", project.name));
    row.append(el("span", "", formatStatus(project.status)));
    list.append(row);
  });
  replaceChildren(container, list);
}

function renderActivityList(container, activities) {
  if (!Array.isArray(activities)) {
    replaceChildren(container, fallbackState("Recent activities"));
    return;
  }
  const validActivities = activities
    .map(normalizeActivity)
    .filter(Boolean)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  if (!validActivities.length) {
    replaceChildren(container, emptyState("recent activities"));
    return;
  }
  const list = el("ul", "record-list");
  validActivities.slice(0, 5).forEach((activity) => {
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

export function renderDashboard(container, data) {
  const heading = el("div", "page-heading");
  const headingCopy = el("div");
  headingCopy.append(el("h1", "", "Dashboard"));
  headingCopy.append(el("p", "", "A clear overview of projects and work."));
  heading.append(headingCopy);

  const projectSummary = el("section", "summary-grid");
  renderProjectSummaries(projectSummary, data.projects);

  const taskSummary = el("section", "summary-grid");
  renderTaskSummaries(taskSummary, data.taskSummaries);

  const lists = el("section", "dashboard-lists");
  const projectCard = el("article", "list-card");
  projectCard.append(el("h2", "", "Recent Projects"));
  const projectBody = el("div");
  renderProjectList(projectBody, data.recentProjects);
  projectCard.append(projectBody);

  const activityCard = el("article", "list-card");
  activityCard.append(el("h2", "", "Recent Activities"));
  const activityBody = el("div");
  renderActivityList(activityBody, data.activities);
  activityCard.append(activityBody);
  lists.append(projectCard, activityCard);

  replaceChildren(container, heading, projectSummary, taskSummary, lists);
}
