export const PROJECT_STATUSES = ["Planned", "Active", "On Hold", "Completed"];
export const PROJECT_STORAGE_KEY = "teamflow.projects";

export function normalizeProject(project, members = []) {
  if (!project || typeof project !== "object") return null;
  const id = typeof project.id === "string" ? project.id.trim() : "";
  const name = typeof project.name === "string" ? project.name.trim() : "";
  if (!id || !name || !PROJECT_STATUSES.includes(project.status)) return null;

  const memberIds = new Set(
    Array.isArray(project.memberIds)
      ? project.memberIds.filter((memberId) =>
          typeof memberId === "string" &&
          members.some((member) => member.id === memberId))
      : []
  );
  const projectManagerId = typeof project.projectManagerId === "string" &&
    members.some((member) => member.id === project.projectManagerId)
    ? project.projectManagerId
    : "";

  const startDate = typeof project.startDate === "string" ? project.startDate : "";
  const deadline = typeof project.deadline === "string" ? project.deadline : "";
  if ((startDate && Number.isNaN(Date.parse(startDate))) ||
      (deadline && Number.isNaN(Date.parse(deadline))) ||
      (startDate && deadline && Date.parse(deadline) < Date.parse(startDate))) {
    return null;
  }

  const updatedAt = typeof project.updatedAt === "string" &&
    !Number.isNaN(Date.parse(project.updatedAt))
    ? project.updatedAt
    : "";
  if (!updatedAt) return null;

  return {
    id,
    name,
    description: typeof project.description === "string" ? project.description.trim() : "",
    startDate,
    deadline,
    status: project.status,
    projectManagerId,
    memberIds: [...memberIds],
    updatedAt
  };
}

export function validateProject(project, projects, members, editingId = null) {
  const errors = {};
  const name = typeof project.name === "string" ? project.name.trim() : "";
  const normalizedName = name.toLowerCase();
  const startDate = typeof project.startDate === "string" ? project.startDate : "";
  const deadline = typeof project.deadline === "string" ? project.deadline : "";

  if (!name) {
    errors.name = "Name is required.";
  } else if (projects.some((item) =>
    item.id !== editingId &&
    item.name.trim().toLowerCase() === normalizedName)) {
    errors.name = "A project with this name already exists.";
  }
  if (!PROJECT_STATUSES.includes(project.status)) {
    errors.status = "Select a valid project status.";
  }
  if ((startDate && Number.isNaN(Date.parse(startDate))) ||
      (deadline && Number.isNaN(Date.parse(deadline)))) {
    errors.dates = "Enter valid project dates.";
  }
  if (startDate && deadline && Date.parse(deadline) < Date.parse(startDate)) {
    errors.deadline = "Deadline cannot be earlier than the start date.";
  }
  if (project.projectManagerId &&
      !members.some((member) => member.id === project.projectManagerId)) {
    errors.projectManagerId = "Select a valid project manager.";
  }
  const memberIds = Array.isArray(project.memberIds) ? [...new Set(project.memberIds)] : [];
  if (memberIds.some((memberId) =>
    !members.some((member) => member.id === memberId))) {
    errors.memberIds = "All assigned members must exist.";
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      id: project.id,
      name,
      description: typeof project.description === "string" ? project.description.trim() : "",
      startDate,
      deadline,
      status: project.status,
      projectManagerId: project.projectManagerId || "",
      memberIds,
      updatedAt: project.updatedAt
    }
  };
}

export function filterProjects(projects, searchText, status) {
  const query = typeof searchText === "string" ? searchText.trim().toLowerCase() : "";
  return projects.filter((project) => {
    const matchesSearch = !query ||
      project.name.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query);
    const matchesStatus = status === "All" || project.status === status;
    return matchesSearch && matchesStatus;
  });
}

export function getProjectSummary(projects) {
  const summary = {
    total: projects.length,
    planned: 0,
    active: 0,
    onHold: 0,
    completed: 0,
    recent: [...projects]
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      .slice(0, 5)
  };
  projects.forEach((project) => {
    if (project.status === "Planned") summary.planned += 1;
    if (project.status === "Active") summary.active += 1;
    if (project.status === "On Hold") summary.onHold += 1;
    if (project.status === "Completed") summary.completed += 1;
  });
  return summary;
}

export function reconcileDeletedMember(projects, deletedMemberId) {
  let affected = 0;
  const reconciled = projects.map((project) => {
    const memberIds = project.memberIds.filter((memberId) => memberId !== deletedMemberId);
    const projectManagerId = project.projectManagerId === deletedMemberId
      ? ""
      : project.projectManagerId;
    if (memberIds.length !== project.memberIds.length || projectManagerId !== project.projectManagerId) {
      affected += 1;
      return {
        ...project,
        memberIds,
        projectManagerId,
        updatedAt: new Date().toISOString()
      };
    }
    return project;
  });
  return { projects: reconciled, affected };
}
