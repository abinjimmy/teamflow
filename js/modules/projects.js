import { el, replaceChildren } from "../utils/render.js";
import { loadArray, saveArray } from "../services/storage.js";
import {
  deleteProjectWithTasks,
  saveProjectWithReconciliation
} from "../services/task-storage.js";
import { normalizeMember } from "./team-member-domain.js";
import {
  canAccessDestination,
  canManageProject,
  filterProjectsForPrincipal
} from "./auth-domain.js";
import {
  PROJECT_STATUSES,
  PROJECT_STORAGE_KEY,
  filterProjects,
  normalizeProject,
  validateProject
} from "./project-domain.js";

const MEMBER_STORAGE_KEY = "teamflow.team-members";

function createId() {
  return globalThis.crypto?.randomUUID?.() ||
    `project-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function feedbackNode(text, tone) {
  const node = el("div", `member-message ${tone}`, text);
  node.setAttribute("role", tone === "error" ? "alert" : "status");
  return node;
}

export function renderProjects(container, initialPrincipal, options = {}) {
  const getCurrentPrincipal = () => options.getCurrentPrincipal
    ? options.getCurrentPrincipal()
    : initialPrincipal;
  const principal = getCurrentPrincipal();
  if (!principal || !canAccessDestination(principal, "projects")) {
    replaceChildren(container, feedbackNode(
      "Your role does not have access to projects.",
      "error"
    ));
    return;
  }
  const isAdmin = principal.account.role === "Admin";
  const canCreate = isAdmin || principal.account.role === "Project Manager";
  const projectLoaded = loadArray(window.localStorage, PROJECT_STORAGE_KEY);
  const memberLoaded = loadArray(window.localStorage, MEMBER_STORAGE_KEY);
  let projects = projectLoaded.ok
    ? projectLoaded.value.map((project) =>
        normalizeProject(project, memberLoaded.ok
          ? memberLoaded.value.map(normalizeMember).filter(Boolean)
          : []))
      .filter(Boolean)
    : [];
  let members = memberLoaded.ok
    ? memberLoaded.value.map(normalizeMember).filter(Boolean)
    : [];

  let loadWarning = "";
  if (!projectLoaded.ok) loadWarning = projectLoaded.error;
  else if (projects.length !== projectLoaded.value.length) {
    loadWarning = "Some saved project records were invalid and could not be displayed.";
  }
  if (!memberLoaded.ok) loadWarning = loadWarning || memberLoaded.error;

  let editingId = null;
  let searchText = "";
  let statusFilter = "All";
  let feedback = null;

  const view = el("section", "project-view");
  const heading = el("div", "page-heading");
  const headingCopy = el("div");
  headingCopy.append(el("h1", "", "Projects"));
  headingCopy.append(el("p", "", "Manage project schedules, status, and team assignments."));
  heading.append(headingCopy);

  const feedbackRegion = el("div", "member-feedback");
  const controls = el("div", "member-controls");
  const search = el("input");
  search.type = "search";
  search.placeholder = "Search name or description";
  search.setAttribute("aria-label", "Search projects");

  const statusSelect = el("select");
  statusSelect.setAttribute("aria-label", "Filter projects by status");
  ["All", ...PROJECT_STATUSES].forEach((status) => {
    const option = el("option", "", status);
    option.value = status;
    statusSelect.append(option);
  });

  const addButton = el("button", "primary-button", "Add Project");
  addButton.type = "button";
  addButton.hidden = !canCreate;
  controls.append(search, statusSelect, addButton);

  const formCard = el("article", "member-form-card");
  formCard.hidden = true;
  const deleteCard = el("aside", "delete-confirmation");
  deleteCard.hidden = true;
  const listRegion = el("div", "member-list-region");

  function setFeedback(text, tone) {
    feedback = text ? feedbackNode(text, tone) : null;
    render();
  }

  function renderForm(project = null) {
    const formPrincipal = getCurrentPrincipal();
    if (!formPrincipal ||
        (project && !canManageProject(formPrincipal, project)) ||
        (!project && !["Admin", "Project Manager"].includes(formPrincipal.account.role))) {
      setFeedback("Your role cannot manage this project.", "error");
      return;
    }
    formCard.hidden = false;
    formCard.replaceChildren();
    formCard.append(el("h2", "", project ? "Edit Project" : "Add Project"));
    const form = el("form", "member-form project-form");
    form.noValidate = true;

    const nameLabel = el("label", "", "Name");
    const nameInput = el("input");
    nameInput.name = "name";
    nameInput.required = true;
    nameInput.value = project?.name || "";

    const descriptionLabel = el("label", "", "Description");
    const descriptionInput = el("textarea");
    descriptionInput.name = "description";
    descriptionInput.rows = 3;
    descriptionInput.value = project?.description || "";

    const startLabel = el("label", "", "Start date");
    const startInput = el("input");
    startInput.name = "startDate";
    startInput.type = "date";
    startInput.value = project?.startDate || "";

    const deadlineLabel = el("label", "", "Deadline");
    const deadlineInput = el("input");
    deadlineInput.name = "deadline";
    deadlineInput.type = "date";
    deadlineInput.value = project?.deadline || "";

    const statusLabel = el("label", "", "Status");
    const statusInput = el("select");
    statusInput.name = "status";
    PROJECT_STATUSES.forEach((status) => {
      const option = el("option", "", status);
      option.value = status;
      statusInput.append(option);
    });
    statusInput.value = project?.status || "Planned";

    const managerLabel = el("label", "", "Project manager");
    const managerInput = el("select");
    managerInput.name = "projectManagerId";
    const managerEmpty = el("option", "", "Unassigned");
    managerEmpty.value = "";
    managerInput.append(managerEmpty);
    const managers = formPrincipal.account.role === "Admin"
      ? members
      : members.filter((member) => member.id === formPrincipal.account.memberId);
    managers.forEach((member) => {
      const option = el("option", "", member.name);
      option.value = member.id;
      managerInput.append(option);
    });
    managerInput.value = formPrincipal.account.role === "Admin"
      ? project?.projectManagerId || ""
      : formPrincipal.account.memberId;
    managerInput.disabled = formPrincipal.account.role !== "Admin";

    const membersLabel = el("label", "", "Assigned members");
    const membersInput = el("select");
    membersInput.name = "memberIds";
    membersInput.multiple = true;
    members.forEach((member) => {
      const option = el("option", "", member.name);
      option.value = member.id;
      option.selected = project?.memberIds?.includes(member.id) || false;
      membersInput.append(option);
    });

    const actions = el("div", "form-actions");
    const save = el("button", "primary-button", "Save Project");
    save.type = "submit";
    const cancel = el("button", "secondary-button", "Cancel");
    cancel.type = "button";
    actions.append(save, cancel);

    form.append(nameLabel, nameInput, descriptionLabel, descriptionInput,
      startLabel, startInput, deadlineLabel, deadlineInput, statusLabel, statusInput,
      managerLabel, managerInput, membersLabel, membersInput, actions);
    formCard.append(form);

    cancel.addEventListener("click", () => {
      editingId = null;
      formCard.hidden = true;
      formCard.replaceChildren();
      setFeedback(null);
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const currentPrincipal = getCurrentPrincipal();
      const existingProject = editingId
        ? projects.find((item) => item.id === editingId)
        : null;
      if (!currentPrincipal ||
          (existingProject && !canManageProject(currentPrincipal, existingProject)) ||
          (!existingProject && !["Admin", "Project Manager"].includes(currentPrincipal.account.role))) {
        setFeedback("Your role cannot save this project.", "error");
        return;
      }
      const candidate = {
        id: editingId || createId(),
        name: nameInput.value,
        description: descriptionInput.value,
        startDate: startInput.value,
        deadline: deadlineInput.value,
        status: statusInput.value,
        projectManagerId: currentPrincipal.account.role === "Project Manager"
          ? currentPrincipal.account.memberId
          : managerInput.value,
        memberIds: [...membersInput.selectedOptions].map((option) => option.value),
        updatedAt: new Date().toISOString()
      };
      const wasEditing = Boolean(editingId);
      const result = validateProject(candidate, projects, members, editingId);
      form.querySelectorAll(".field-error").forEach((item) => item.remove());
      if (!result.ok) {
        [
          [nameInput, result.errors.name],
          [statusInput, result.errors.status],
          [deadlineInput, result.errors.deadline || result.errors.dates],
          [managerInput, result.errors.projectManagerId],
          [membersInput, result.errors.memberIds]
        ].forEach(([input, error]) => {
          if (error) {
            input.insertAdjacentElement("beforebegin", el("span", "field-error", error));
            input.setAttribute("aria-invalid", "true");
          } else {
            input.removeAttribute("aria-invalid");
          }
        });
        setFeedback("Please correct the highlighted project details.", "error");
        return;
      }

      const previousProject = wasEditing
        ? projects.find((item) => item.id === editingId)
        : null;
      const next = wasEditing
        ? projects.map((item) => item.id === editingId ? result.value : item)
        : [...projects, result.value];
      const saved = wasEditing
        ? saveProjectWithReconciliation(
            window.localStorage,
            next,
            previousProject,
            result.value
          )
        : saveArray(window.localStorage, PROJECT_STORAGE_KEY, next);
      if (!saved.ok) {
        setFeedback(saved.error, "error");
        return;
      }
      projects = next;
      editingId = null;
      formCard.hidden = true;
      formCard.replaceChildren();
      const feedbackText = wasEditing && saved.clearedAssignees
        ? `Project updated successfully. Unassigned ${saved.clearedAssignees} task(s) whose assignee is no longer assigned to this project.`
        : wasEditing ? "Project updated successfully." : "Project added successfully.";
      setFeedback(feedbackText, "success");
    });
    nameInput.focus();
  }

  function confirmDelete(project) {
    const currentPrincipal = getCurrentPrincipal();
    if (!currentPrincipal || !canManageProject(currentPrincipal, project)) {
      setFeedback("Your role cannot delete this project.", "error");
      return;
    }
    deleteCard.hidden = false;
    deleteCard.replaceChildren();
    deleteCard.append(el("h2", "", "Delete project?"),
      el("p", "", `Remove ${project.name} from the project list?`));
    const actions = el("div", "form-actions");
    const confirm = el("button", "danger-button", "Delete Project");
    confirm.type = "button";
    const cancel = el("button", "secondary-button", "Cancel");
    cancel.type = "button";
    actions.append(confirm, cancel);
    deleteCard.append(actions);

    confirm.addEventListener("click", () => {
      const latestPrincipal = getCurrentPrincipal();
      if (!latestPrincipal || !canManageProject(latestPrincipal, project)) {
        setFeedback("Your role cannot delete this project.", "error");
        return;
      }
      const next = projects.filter((item) => item.id !== project.id);
      const saved = deleteProjectWithTasks(window.localStorage, next, project);
      if (!saved.ok) {
        setFeedback(saved.error, "error");
        return;
      }
      projects = next;
      deleteCard.hidden = true;
      setFeedback(
        `Project and ${saved.removedTasks} task(s) deleted successfully.`,
        "success"
      );
    });
    cancel.addEventListener("click", () => {
      deleteCard.hidden = true;
      setFeedback(null);
    });
  }

  function renderList() {
    const currentPrincipal = getCurrentPrincipal();
    if (!currentPrincipal) return;
    const scopedProjects = filterProjectsForPrincipal(currentPrincipal, projects);
    const visible = filterProjects(scopedProjects, searchText, statusFilter);
    if (!scopedProjects.length) {
      replaceChildren(listRegion,
        el("div", "empty-state", canCreate
          ? "No projects yet. Add the first project."
          : "No projects are assigned to your account."));
      return;
    }
    if (!visible.length) {
      replaceChildren(listRegion,
        el("div", "empty-state", "No projects match your search and status filter."));
      return;
    }

    const table = el("div", "member-table project-table");
    visible.forEach((project) => {
      const manager = members.find((member) => member.id === project.projectManagerId);
      const assigned = project.memberIds
        .map((memberId) => members.find((member) => member.id === memberId)?.name)
        .filter(Boolean);
      const row = el("div", "member-row project-row");
      row.append(
        el("strong", "project-name", project.name),
        el("span", "project-status", project.status),
        el("span", "project-dates",
          `${project.startDate || "No start"} — ${project.deadline || "No deadline"}`),
        el("span", "project-manager", manager?.name || "Unassigned"),
        el("span", "project-members", assigned.join(", ") || "No assigned members")
      );
      if (canManageProject(currentPrincipal, project)) {
        const actions = el("div", "member-actions");
        const edit = el("button", "secondary-button", "Edit");
        edit.type = "button";
        edit.addEventListener("click", () => {
          const latestPrincipal = getCurrentPrincipal();
          if (!latestPrincipal || !canManageProject(latestPrincipal, project)) {
            setFeedback("Your role cannot edit this project.", "error");
            return;
          }
          editingId = project.id;
          renderForm(project);
        });
        const remove = el("button", "danger-text-button", "Delete");
        remove.type = "button";
        remove.addEventListener("click", () => confirmDelete(project));
        actions.append(edit, remove);
        row.append(actions);
      }
      table.append(row);
    });
    replaceChildren(listRegion, table);
  }

  function render() {
    feedbackRegion.replaceChildren();
    if (loadWarning) feedbackRegion.append(feedbackNode(loadWarning, "error"));
    if (feedback) feedbackRegion.append(feedback);
    renderList();
  }

  search.addEventListener("input", () => {
    searchText = search.value;
    renderList();
  });
  statusSelect.addEventListener("change", () => {
    statusFilter = statusSelect.value;
    renderList();
  });
  addButton.addEventListener("click", () => {
    const currentPrincipal = getCurrentPrincipal();
    if (!currentPrincipal ||
        !["Admin", "Project Manager"].includes(currentPrincipal.account.role)) {
      setFeedback("Your role cannot create projects.", "error");
      return;
    }
    editingId = null;
    renderForm();
  });

  view.append(heading, feedbackRegion, controls, formCard, deleteCard, listRegion);
  replaceChildren(container, view);
  render();
}
