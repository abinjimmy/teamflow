import { el, replaceChildren } from "../utils/render.js";
import { loadArray } from "../services/storage.js";
import {
  loadTaskActivities,
  loadTasks,
  saveTaskState
} from "../services/task-storage.js";
import { normalizeMember } from "./team-member-domain.js";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  filterTasks,
  getAllowedTaskStatusTransitions,
  isTaskOverdue,
  normalizeTask,
  normalizeTaskActivity,
  validateTask
} from "./task-domain.js";
import { normalizeProject, PROJECT_STORAGE_KEY } from "./project-domain.js";
import {
  canAccessDestination,
  canManageTask,
  canUpdateTaskStatus,
  filterProjectsForPrincipal,
  filterTasksForPrincipal
} from "./auth-domain.js";

const MEMBER_STORAGE_KEY = "teamflow.team-members";

function createId(prefix) {
  return globalThis.crypto?.randomUUID?.() ||
    `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function message(text, tone) {
  const node = el("div", `task-feedback member-message ${tone}`, text);
  node.setAttribute("role", tone === "error" ? "alert" : "status");
  return node;
}

function createField(name, labelText, input) {
  const field = el("div", "task-field");
  const label = el("label", "", labelText);
  label.htmlFor = `task-${name}`;
  input.id = `task-${name}`;
  input.name = name;
  field.append(label, input);
  return field;
}

function createSelect(name, label, values, selectedValue) {
  const select = el("select");
  values.forEach(({ value, label: optionLabel }) => {
    const option = el("option", "", optionLabel);
    option.value = value;
    select.append(option);
  });
  select.value = selectedValue;
  return createField(name, label, select);
}

export function renderTasks(container, initialPrincipal, options = {}) {
  const getCurrentPrincipal = () => options.getCurrentPrincipal
    ? options.getCurrentPrincipal()
    : initialPrincipal;
  const principal = getCurrentPrincipal();
  if (!principal || !canAccessDestination(principal, "tasks")) {
    replaceChildren(container, message(
      "Your role does not have access to tasks.",
      "error"
    ));
    return;
  }
  const canCreateTasks = ["Admin", "Project Manager"].includes(principal.account.role);
  const membersLoaded = loadArray(window.localStorage, MEMBER_STORAGE_KEY);
  const members = membersLoaded.ok
    ? membersLoaded.value.map(normalizeMember).filter(Boolean)
    : [];
  const projectsLoaded = loadArray(window.localStorage, PROJECT_STORAGE_KEY);
  const projects = projectsLoaded.ok
    ? projectsLoaded.value.map((project) => normalizeProject(project, members)).filter(Boolean)
    : [];
  const tasksLoaded = loadTasks(window.localStorage);
  const activitiesLoaded = loadTaskActivities(window.localStorage);
  let tasks = tasksLoaded.ok
    ? tasksLoaded.value.map((task) => normalizeTask(task, projects, members)).filter(Boolean)
    : [];
  let activities = activitiesLoaded.ok
    ? activitiesLoaded.value.map(normalizeTaskActivity).filter(Boolean)
    : [];
  const loadErrors = [];
  if (!membersLoaded.ok) loadErrors.push(membersLoaded.error);
  else if (members.length !== membersLoaded.value.length) {
    loadErrors.push("Some saved member records could not be used by tasks.");
  }
  if (!projectsLoaded.ok) loadErrors.push(projectsLoaded.error);
  else if (projects.length !== projectsLoaded.value.length) {
    loadErrors.push("Some saved project records could not be used by tasks.");
  }
  if (!tasksLoaded.ok) loadErrors.push(tasksLoaded.error);
  else if (tasks.length !== tasksLoaded.value.length) {
    loadErrors.push("Some saved task records were invalid and could not be displayed.");
  }
  if (!activitiesLoaded.ok) loadErrors.push(activitiesLoaded.error);
  else if (activities.length !== activitiesLoaded.value.length) {
    loadErrors.push("Some saved task activity records were invalid and could not be displayed.");
  }

  const view = el("section", "task-view");
  const heading = el("div", "page-heading");
  const headingCopy = el("div");
  headingCopy.append(el("h1", "", "Tasks"));
  headingCopy.append(el("p", "", "Plan, assign, and track project work."));
  heading.append(headingCopy);

  const feedbackRegion = el("div", "task-feedback-region");
  const controls = el("div", "task-controls");
  const search = el("input");
  search.type = "search";
  search.className = "task-filter-search";
  search.placeholder = "Search title or description";
  search.setAttribute("aria-label", "Search tasks by title or description");
  const projectFilter = el("select");
  projectFilter.setAttribute("aria-label", "Filter tasks by project");
  const allProjects = el("option", "", "All projects");
  allProjects.value = "";
  projectFilter.append(allProjects);
  const availableProjects = filterProjectsForPrincipal(principal, projects);
  availableProjects.forEach((project) => {
    const option = el("option", "", project.name);
    option.value = project.id;
    projectFilter.append(option);
  });
  const assigneeFilter = el("select");
  assigneeFilter.setAttribute("aria-label", "Filter tasks by assignee");
  const allAssignees = el("option", "", "All assignees");
  allAssignees.value = "";
  assigneeFilter.append(allAssignees);
  const associatedMemberIds = new Set(availableProjects.flatMap((project) => [
    ...(project.memberIds || []),
    ...(project.projectManagerId ? [project.projectManagerId] : [])
  ]));
  members.filter((member) => associatedMemberIds.has(member.id)).forEach((member) => {
    const option = el("option", "", member.name);
    option.value = member.id;
    assigneeFilter.append(option);
  });
  const statusFilter = el("select");
  statusFilter.setAttribute("aria-label", "Filter tasks by status");
  const allStatuses = el("option", "", "All statuses");
  allStatuses.value = "";
  statusFilter.append(allStatuses);
  TASK_STATUSES.forEach((status) => {
    const option = el("option", "", status);
    option.value = status;
    statusFilter.append(option);
  });
  const addButton = el("button", "primary-button", "Add Task");
  addButton.type = "button";
  addButton.hidden = !canCreateTasks;
  addButton.disabled = loadErrors.length > 0 ||
    filterProjectsForPrincipal(principal, projects).length === 0;
  controls.append(search, projectFilter, assigneeFilter, statusFilter, addButton);

  const formCard = el("article", "task-form-card");
  formCard.hidden = true;
  const deleteCard = el("aside", "delete-confirmation task-delete-confirmation");
  deleteCard.hidden = true;
  const listRegion = el("div", "task-list-region");
  let editingId = null;
  let feedback = null;
  let searchText = "";

  function renderFeedback() {
    const messages = loadErrors.map((text) => message(text, "error"));
    if (projectsLoaded.ok && projects.length === 0) {
      messages.push(message("Add a project before creating a task.", "error"));
    }
    if (feedback) messages.push(feedback);
    replaceChildren(feedbackRegion, ...messages);
  }

  function appendFieldError(field, errorText) {
    const input = field.querySelector("input, textarea, select");
    if (!input) return;
    input.setAttribute("aria-invalid", "true");
    const error = el("span", "field-error task-field-error", errorText);
    error.id = `${input.id}-error`;
    input.setAttribute("aria-describedby", error.id);
    field.append(error);
  }

  function renderForm(task = null) {
    const formPrincipal = getCurrentPrincipal();
    if (!formPrincipal ||
        (task && !canManageTask(formPrincipal, task, projects)) ||
        (!task && !["Admin", "Project Manager"].includes(formPrincipal.account.role))) {
      feedback = message("Your role cannot manage this task.", "error");
      renderFeedback();
      return;
    }
    formCard.hidden = false;
    formCard.replaceChildren(el("h2", "", task ? "Edit Task" : "Add Task"));
    const form = el("form", "task-form");
    form.noValidate = true;

    const titleInput = el("input");
    titleInput.type = "text";
    titleInput.required = true;
    titleInput.value = task?.title || "";

    const descriptionInput = el("textarea");
    descriptionInput.rows = 3;
    descriptionInput.value = task?.description || "";

    const projectSelect = el("select");
    const allowedProjects = filterProjectsForPrincipal(formPrincipal, projects);
    const projectOptions = [{ value: "", label: "Select a project" },
      ...allowedProjects.map((project) => ({ value: project.id, label: project.name }))];
    projectOptions.forEach(({ value, label }) => {
      const option = el("option", "", label);
      option.value = value;
      projectSelect.append(option);
    });
    projectSelect.value = task?.projectId || "";

    const assigneeSelect = el("select");
    const titleField = createField("title", "Title", titleInput);
    const descriptionField = createField("description", "Description", descriptionInput);
    const projectField = createField("projectId", "Project", projectSelect);
    const assigneeField = createField("assigneeId", "Assignee", assigneeSelect);
    const priorityField = createSelect("priority", "Priority",
      TASK_PRIORITIES.map((value) => ({ value, label: value })),
      task?.priority || "Medium");
    const actualPrioritySelect = priorityField.querySelector("select");
    const deadlineInput = el("input");
    deadlineInput.type = "date";
    deadlineInput.value = task?.deadline || "";
    const deadlineField = createField("deadline", "Deadline", deadlineInput);
    const editableStatuses = task
      ? [task.status, ...getAllowedTaskStatusTransitions(task.status)]
      : TASK_STATUSES;
    const statusField = createSelect("status", "Status",
      editableStatuses.map((value) => ({ value, label: value })),
      task?.status || "To Do");
    const actualStatusSelect = statusField.querySelector("select");
    actualStatusSelect.disabled = task?.status === "Done";

    function populateAssignees(selectedId = "") {
      const project = projects.find((item) => item.id === projectSelect.value);
      const eligibleIds = new Set([
        ...(project?.memberIds || []),
        ...(project?.projectManagerId ? [project.projectManagerId] : [])
      ]);
      const options = [el("option", "", "Unassigned")];
      options[0].value = "";
      members.filter((member) => eligibleIds.has(member.id)).forEach((member) => {
        const option = el("option", "", member.name);
        option.value = member.id;
        options.push(option);
      });
      replaceChildren(assigneeSelect, ...options);
      assigneeSelect.value = selectedId;
    }
    populateAssignees(task?.assigneeId || "");
    projectSelect.addEventListener("change", () => populateAssignees());

    const actions = el("div", "form-actions task-actions");
    const submit = el("button", "primary-button", task ? "Save Task" : "Create Task");
    submit.type = "submit";
    const cancel = el("button", "secondary-button", "Cancel");
    cancel.type = "button";
    actions.append(submit, cancel);
    form.append(titleField, descriptionField, projectField, assigneeField,
      priorityField, deadlineField, statusField, actions);
    formCard.append(form);

    cancel.addEventListener("click", () => {
      editingId = null;
      formCard.hidden = true;
      formCard.replaceChildren();
      feedback = null;
      renderFeedback();
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const currentPrincipal = getCurrentPrincipal();
      const existingTask = editingId
        ? tasks.find((item) => item.id === editingId)
        : null;
      if (!currentPrincipal ||
          (existingTask && !canManageTask(currentPrincipal, existingTask, projects)) ||
          (!existingTask && !["Admin", "Project Manager"].includes(currentPrincipal.account.role))) {
        feedback = message("Your role cannot save this task.", "error");
        renderFeedback();
        return;
      }
      form.querySelectorAll(".task-field-error").forEach((node) => node.remove());
      form.querySelectorAll("[aria-invalid='true']").forEach((input) => {
        input.removeAttribute("aria-invalid");
        input.removeAttribute("aria-describedby");
      });
      const now = new Date().toISOString();
      const candidate = {
        id: editingId || createId("task"),
        title: titleInput.value,
        description: descriptionInput.value,
        projectId: projectSelect.value,
        assigneeId: assigneeSelect.value,
        priority: actualPrioritySelect.value,
        deadline: deadlineInput.value,
        status: actualStatusSelect.value,
        createdAt: task?.createdAt || now,
        updatedAt: now
      };
      const candidateProject = projects.find((project) =>
        project.id === candidate.projectId);
      if (!currentPrincipal || !canManageTask(
        currentPrincipal,
        candidate,
        candidateProject ? [candidateProject] : []
      )) {
        feedback = message("Your role cannot manage tasks in this project.", "error");
        renderFeedback();
        return;
      }
      const result = validateTask(candidate, tasks, projects, members, editingId);
      const errors = result.ok ? {} : result.errors;
      [
        [titleField, errors.title],
        [projectField, errors.projectId],
        [assigneeField, errors.assigneeId],
        [priorityField, errors.priority],
        [deadlineField, errors.deadline],
        [statusField, errors.status]
      ].forEach(([field, error]) => {
        if (error) appendFieldError(field, error);
      });
      if (!result.ok) {
        feedback = message(
          errors.form || "Please correct the highlighted task details.",
          "error"
        );
        renderFeedback();
        return;
      }

      const wasEditing = Boolean(editingId);
      const nextTasks = wasEditing
        ? tasks.map((item) => item.id === editingId ? result.value : item)
        : [...tasks, result.value];
      const activity = {
        id: createId("activity"),
        taskId: result.value.id,
        projectId: result.value.projectId,
        action: wasEditing
          ? task.status === result.value.status ? "task_updated" : "status_changed"
          : "task_created",
        description: wasEditing
          ? task.status === result.value.status
            ? `Task "${result.value.title}" was updated.`
            : `Task "${result.value.title}" status changed from ${task.status} to ${result.value.status}.`
          : `Task "${result.value.title}" was created.`,
        timestamp: now
      };
      const nextActivities = [...activities, activity];
      const saved = saveTaskState(window.localStorage, nextTasks, nextActivities);
      if (!saved.ok) {
        feedback = message(saved.error, "error");
        renderFeedback();
        return;
      }

      tasks = nextTasks;
      activities = nextActivities;
      editingId = null;
      formCard.hidden = true;
      formCard.replaceChildren();
      feedback = message(
        wasEditing ? "Task updated successfully." : "Task created successfully.",
        "success"
      );
      renderFeedback();
      renderList();
    });
    titleInput.focus();
  }

  function confirmDelete(task) {
    const currentPrincipal = getCurrentPrincipal();
    if (!currentPrincipal || !canManageTask(currentPrincipal, task, projects)) {
      feedback = message("Your role cannot delete this task.", "error");
      renderFeedback();
      return;
    }
    deleteCard.hidden = false;
    deleteCard.replaceChildren(
      el("h2", "", "Delete task?"),
      el("p", "", `Remove "${task.title}" from this project?`)
    );
    deleteCard.setAttribute("role", "alertdialog");
    deleteCard.setAttribute("aria-label", "Confirm task deletion");
    const actions = el("div", "form-actions");
    const confirm = el("button", "danger-button", "Delete Task");
    confirm.type = "button";
    const cancel = el("button", "secondary-button", "Cancel");
    cancel.type = "button";
    actions.append(confirm, cancel);
    deleteCard.append(actions);
    confirm.addEventListener("click", () => {
      const latestPrincipal = getCurrentPrincipal();
      if (!latestPrincipal || !canManageTask(latestPrincipal, task, projects)) {
        feedback = message("Your role cannot delete this task.", "error");
        renderFeedback();
        return;
      }
      const nextTasks = tasks.filter((item) => item.id !== task.id);
      const activity = {
        id: createId("activity"),
        taskId: task.id,
        projectId: task.projectId,
        action: "task_deleted",
        description: `Task "${task.title}" was deleted.`,
        timestamp: new Date().toISOString()
      };
      const nextActivities = [...activities, activity];
      const saved = saveTaskState(window.localStorage, nextTasks, nextActivities);
      if (!saved.ok) {
        feedback = message(saved.error, "error");
        renderFeedback();
        return;
      }
      tasks = nextTasks;
      activities = nextActivities;
      deleteCard.hidden = true;
      feedback = message("Task deleted successfully.", "success");
      renderFeedback();
      renderList();
    });
    cancel.addEventListener("click", () => {
      deleteCard.hidden = true;
      feedback = null;
      renderFeedback();
    });
    cancel.focus();
  }

  function renderList() {
    const currentPrincipal = getCurrentPrincipal();
    if (!currentPrincipal) return;
    const visibleTasks = filterTasksForPrincipal(currentPrincipal, tasks, projects);
    if (!visibleTasks.length) {
      replaceChildren(listRegion,
        el("div", "task-empty empty-state",
          currentPrincipal.account.role === "Team Member"
            ? "No tasks are available in your projects."
            : "No tasks yet. Add the first task to a project."));
      return;
    }
    const filteredTasks = filterTasks(visibleTasks, searchText, {
      projectId: projectFilter.value,
      assigneeId: assigneeFilter.value,
      status: statusFilter.value
    });
    if (!filteredTasks.length) {
      replaceChildren(listRegion,
        el("div", "task-empty empty-state", "No tasks match your search and filters."));
      return;
    }
    const list = el("div", "task-list");
    filteredTasks.forEach((task) => {
      const project = projects.find((item) => item.id === task.projectId);
      const assignee = members.find((item) => item.id === task.assigneeId);
      const row = el("article", "task-row");
      const main = el("div", "task-row-main");
      main.append(el("strong", "task-title", task.title));
      if (task.description) main.append(el("p", "task-description", task.description));
      const value = (className, label, text) => {
        const node = el("span", className, text);
        node.dataset.label = label;
        return node;
      };
      const deadline = value("task-deadline", "Deadline", task.deadline || "No deadline");
      if (isTaskOverdue(task)) {
        row.classList.add("task-overdue");
        deadline.append(el("strong", "task-overdue-label", "Overdue"));
      }
      row.append(
        main,
        value("task-project", "Project", project?.name || "Unavailable"),
        value("task-assignee", "Assignee", assignee?.name || "Unassigned"),
        value("task-priority", "Priority", task.priority),
        deadline,
        value("task-status", "Status", task.status)
      );
      if (canManageTask(currentPrincipal, task, projects)) {
        const actions = el("div", "task-actions");
        const edit = el("button", "secondary-button", "Edit");
        edit.type = "button";
        edit.disabled = loadErrors.length > 0;
        edit.addEventListener("click", () => {
          const latestPrincipal = getCurrentPrincipal();
          if (!latestPrincipal || !canManageTask(latestPrincipal, task, projects)) {
            feedback = message("Your role cannot edit this task.", "error");
            renderFeedback();
            return;
          }
          editingId = task.id;
          renderForm(task);
        });
        const remove = el("button", "danger-text-button", "Delete");
        remove.type = "button";
        remove.disabled = loadErrors.length > 0;
        remove.addEventListener("click", () => confirmDelete(task));
        actions.append(edit, remove);
        row.append(actions);
      } else if (currentPrincipal.account.role === "Team Member" &&
          task.assigneeId === currentPrincipal.account.memberId) {
        const transitions = getAllowedTaskStatusTransitions(task.status);
        if (transitions.length) {
          const actions = el("div", "task-actions");
          const statusUpdate = el("select");
          statusUpdate.setAttribute("aria-label", `New status for ${task.title}`);
          transitions.forEach((status) => {
            const option = el("option", "", status);
            option.value = status;
            statusUpdate.append(option);
          });
          const update = el("button", "secondary-button", "Update status");
          update.type = "button";
          update.addEventListener("click", () => {
            const latestPrincipal = getCurrentPrincipal();
            const latestTask = tasks.find((item) => item.id === task.id);
            const latestProject = projects.find((item) => item.id === task.projectId);
            if (!latestPrincipal || !canUpdateTaskStatus(
              latestPrincipal,
              latestTask,
              latestProject,
              statusUpdate.value
            )) {
              feedback = message("You can update status only on your assigned tasks.", "error");
              renderFeedback();
              return;
            }
            const now = new Date().toISOString();
            const updatedTask = { ...latestTask, status: statusUpdate.value, updatedAt: now };
            const nextTasks = tasks.map((item) =>
              item.id === latestTask.id ? updatedTask : item);
            const nextActivities = [...activities, {
              id: createId("activity"),
              taskId: latestTask.id,
              projectId: latestTask.projectId,
              action: "status_changed",
              description: `Task "${latestTask.title}" status changed from ${latestTask.status} to ${updatedTask.status}.`,
              timestamp: now
            }];
            const saved = saveTaskState(window.localStorage, nextTasks, nextActivities);
            if (!saved.ok) {
              feedback = message(saved.error, "error");
              renderFeedback();
              return;
            }
            tasks = nextTasks;
            activities = nextActivities;
            feedback = message("Task status updated successfully.", "success");
            renderFeedback();
            renderList();
          });
          actions.append(statusUpdate, update);
          row.append(actions);
        }
      }
      list.append(row);
    });
    replaceChildren(listRegion, list);
  }

  addButton.addEventListener("click", () => {
    const currentPrincipal = getCurrentPrincipal();
    if (addButton.disabled || !currentPrincipal ||
        !["Admin", "Project Manager"].includes(currentPrincipal.account.role)) {
      feedback = message("Your role cannot create tasks.", "error");
      renderFeedback();
      return;
    }
    editingId = null;
    renderForm();
  });
  search.addEventListener("input", () => {
    searchText = search.value;
    renderList();
  });
  [projectFilter, assigneeFilter, statusFilter].forEach((filter) => {
    filter.addEventListener("change", renderList);
  });

  view.append(heading, feedbackRegion, controls, formCard, deleteCard, listRegion);
  replaceChildren(container, view);
  renderFeedback();
  renderList();
}
