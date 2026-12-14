export const destinations = [
  "dashboard",
  "projects",
  "tasks",
  "team-members",
  "reports",
  "settings"
];

export const sampleData = {
  projects: [
    { id: "p-1", name: "Website Redesign", status: "active", completionPercent: 72 },
    { id: "p-2", name: "Mobile Launch", status: "at-risk", completionPercent: 48 },
    { id: "p-3", name: "Analytics Upgrade", status: "planned", completionPercent: 12 }
  ],
  taskSummaries: [
    { id: "t-1", label: "Completed", count: 24, status: "This week" },
    { id: "t-2", label: "In Progress", count: 11, status: "Active" },
    { id: "t-3", label: "Due Soon", count: 5, status: "Deadline" },
    { id: "t-4", label: "Overdue", count: 2, status: "Needs attention" }
  ],
  recentProjects: [
    { id: "p-1", name: "Website Redesign", status: "active", completionPercent: 72 },
    { id: "p-2", name: "Mobile Launch", status: "at-risk", completionPercent: 48 },
    { id: "p-3", name: "Analytics Upgrade", status: "planned", completionPercent: 12 }
  ],
  activities: [
    { id: "a-1", description: "Website wireframes approved", timestamp: "2026-12-14T09:30:00Z" },
    { id: "a-2", description: "Mobile Launch task assigned", timestamp: "2026-12-14T08:15:00Z" },
    { id: "a-3", description: "Analytics requirements updated", timestamp: "2026-12-13T16:45:00Z" }
  ],
  notifications: [
    { id: "n-1", message: "Website Redesign was updated", read: false },
    { id: "n-2", message: "Two tasks are due this week", read: true }
  ],
  profile: { name: "Alex Morgan", roleLabel: "Project Manager" }
};

function validText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function normalizeProject(project) {
  if (!project || !validText(project.id) || !validText(project.name) || !validText(project.status)) {
    return null;
  }
  const completion = project.completionPercent;
  if (completion !== undefined &&
    (!Number.isInteger(completion) || completion < 0 || completion > 100)) {
    return null;
  }
  return { ...project, completionPercent: completion ?? 0 };
}

export function normalizeTaskSummary(task) {
  if (!task || !validText(task.id) || !validText(task.label) ||
    !Number.isInteger(task.count) || task.count < 0) {
    return null;
  }
  return { ...task };
}

export function normalizeActivity(activity) {
  if (!activity || !validText(activity.id) || !validText(activity.description) ||
    !validText(activity.timestamp) || Number.isNaN(Date.parse(activity.timestamp))) {
    return null;
  }
  return { ...activity };
}

export function normalizeNotification(notification) {
  if (!notification || !validText(notification.id) || !validText(notification.message) ||
    typeof notification.read !== "boolean") {
    return null;
  }
  return { ...notification };
}
