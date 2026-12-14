import { el, replaceChildren } from "../utils/render.js";
import { loadArray, saveArray } from "../services/storage.js";
import {
  MEMBER_ROLES,
  filterMembers,
  normalizeMember,
  validateMember
} from "./team-member-domain.js";

const STORAGE_KEY = "teamflow.team-members";

function createId() {
  return globalThis.crypto?.randomUUID?.() ||
    `member-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function message(text, tone) {
  const node = el("div", `member-message ${tone}`, text);
  node.setAttribute("role", tone === "error" ? "alert" : "status");
  return node;
}

export function renderTeamMembers(container) {
  const loaded = loadArray(window.localStorage, STORAGE_KEY);
  let members = [];
  let loadWarning = "";
  if (loaded.ok) {
    members = loaded.value.map(normalizeMember).filter(Boolean);
    if (members.length !== loaded.value.length) {
      loadWarning = "Some saved member records were invalid and could not be displayed.";
    }
  } else {
    loadWarning = loaded.error;
  }

  const view = el("section", "member-view");
  const heading = el("div", "page-heading");
  const headingCopy = el("div");
  headingCopy.append(el("h1", "", "Team Members"));
  headingCopy.append(el("p", "", "Manage team member details and roles."));
  heading.append(headingCopy);

  let editingId = null;
  let searchText = "";
  let roleFilter = "All";
  let feedback = null;

  const feedbackRegion = el("div", "member-feedback");
  const controls = el("div", "member-controls");
  const search = el("input");
  search.type = "search";
  search.id = "member-search";
  search.placeholder = "Search name or email";
  search.setAttribute("aria-label", "Search team members");

  const roleSelect = el("select");
  roleSelect.id = "member-role-filter";
  roleSelect.setAttribute("aria-label", "Filter team members by role");
  ["All", ...MEMBER_ROLES].forEach((role) => {
    const option = el("option", "", role);
    option.value = role;
    roleSelect.append(option);
  });

  const addButton = el("button", "primary-button", "Add Member");
  addButton.type = "button";
  controls.append(search, roleSelect, addButton);

  const listRegion = el("div", "member-list-region");
  const formCard = el("article", "member-form-card", "");
  formCard.hidden = true;
  const deleteCard = el("aside", "delete-confirmation");
  deleteCard.hidden = true;

  function setFeedback(text, tone) {
    feedback = text ? message(text, tone) : null;
    render();
  }

  function renderForm(member = null) {
    formCard.hidden = false;
    formCard.replaceChildren();

    const formHeading = el("h2", "", member ? "Edit Member" : "Add Member");
    const form = el("form", "member-form");
    form.noValidate = true;

    const nameLabel = el("label", "", "Name");
    const nameInput = el("input");
    nameInput.name = "name";
    nameInput.required = true;
    nameInput.value = member?.name || "";

    const emailLabel = el("label", "", "Email");
    const emailInput = el("input");
    emailInput.name = "email";
    emailInput.type = "email";
    emailInput.required = true;
    emailInput.value = member?.email || "";

    const roleLabel = el("label", "", "Role");
    const roleInput = el("select");
    roleInput.name = "role";
    roleInput.required = true;
    MEMBER_ROLES.forEach((role) => {
      const option = el("option", "", role);
      option.value = role;
      roleInput.append(option);
    });
    roleInput.value = member?.role || "Team Member";

    const actions = el("div", "form-actions");
    const save = el("button", "primary-button", "Save Member");
    save.type = "submit";
    const cancel = el("button", "secondary-button", "Cancel");
    cancel.type = "button";
    actions.append(save, cancel);

    form.append(nameLabel, nameInput, emailLabel, emailInput, roleLabel, roleInput, actions);
    formCard.append(formHeading, form);

    cancel.addEventListener("click", () => {
      editingId = null;
      formCard.hidden = true;
      formCard.replaceChildren();
      setFeedback(null);
    });

    form.addEventListener("submit", (event) => {
      event.preventEvent?.();
      event.preventDefault();
      const candidate = {
        id: editingId || createId(),
        name: nameInput.value,
        email: emailInput.value,
        role: roleInput.value
      };
      const result = validateMember(candidate, members, editingId);
      form.querySelectorAll(".field-error").forEach((item) => item.remove());
      if (!result.ok) {
        [
          [nameInput, result.errors.name],
          [emailInput, result.errors.email],
          [roleInput, result.errors.role]
        ].forEach(([input, error]) => {
          if (error) {
            input.insertAdjacentElement("beforebegin",
              el("span", "field-error", error));
            input.setAttribute("aria-invalid", "true");
          } else {
            input.removeAttribute("aria-invalid");
          }
        });
        setFeedback("Please correct the highlighted member details.", "error");
        return;
      }

      const next = editingId
        ? members.map((item) => item.id === editingId ? result.value : item)
        : [...members, result.value];
      const wasEditing = Boolean(editingId);
      const saved = saveArray(window.localStorage, STORAGE_KEY, next);
      if (!saved.ok) {
        setFeedback(saved.error, "error");
        return;
      }

      members = next;
      editingId = null;
      formCard.hidden = true;
      formCard.replaceChildren();
      setFeedback(wasEditing ? "Member updated successfully." : "Member added successfully.", "success");
    });

    nameInput.focus();
  }

  function confirmDelete(member) {
    deleteCard.hidden = false;
    deleteCard.replaceChildren();
    deleteCard.append(
      el("h2", "", "Delete member?"),
      el("p", "", `Remove ${member.name} from the team?`)
    );
    const actions = el("div", "form-actions");
    const confirm = el("button", "danger-button", "Delete Member");
    confirm.type = "button";
    const cancel = el("button", "secondary-button", "Cancel");
    cancel.type = "button";
    actions.append(confirm, cancel);
    deleteCard.append(actions);

    confirm.addEventListener("click", () => {
      const next = members.filter((item) => item.id !== member.id);
      const saved = saveArray(window.localStorage, STORAGE_KEY, next);
      if (!saved.ok) {
        setFeedback(saved.error, "error");
        deleteCard.hidden = true;
        return;
      }
      members = next;
      deleteCard.hidden = true;
      setFeedback("Member deleted successfully.", "success");
    });
    cancel.addEventListener("click", () => {
      deleteCard.hidden = true;
      setFeedback(null);
    });
  }

  function renderList() {
    const visible = filterMembers(members, searchText, roleFilter);
    if (!members.length) {
      const empty = el("div", "empty-state");
      empty.append(el("strong", "", "No team members yet"));
      empty.append(el("p", "", "Add the first member to build your team."));
      replaceChildren(listRegion, empty);
      return;
    }
    if (!visible.length) {
      replaceChildren(listRegion, el("div", "empty-state", "No team members match your filters."));
      return;
    }

    const list = el("div", "member-table");
    const header = el("div", "member-row member-row-header");
    header.append(el("strong", "", "Name"), el("strong", "", "Email"),
      el("strong", "", "Role"), el("strong", "", "Actions"));
    list.append(header);

    visible.forEach((member) => {
      const row = el("div", "member-row");
      row.append(el("span", "member-name", member.name),
        el("span", "member-email", member.email),
        el("span", "member-role", member.role));
      const actions = el("div", "member-actions");
      const edit = el("button", "secondary-button", "Edit");
      edit.type = "button";
      edit.addEventListener("click", () => {
        editingId = member.id;
        renderForm(member);
      });
      const remove = el("button", "danger-text-button", "Delete");
      remove.type = "button";
      remove.addEventListener("click", () => confirmDelete(member));
      actions.append(edit, remove);
      row.append(actions);
      list.append(row);
    });
    replaceChildren(listRegion, list);
  }

  function render() {
    feedbackRegion.replaceChildren();
    if (loadWarning) feedbackRegion.append(message(loadWarning, "error"));
    if (feedback) feedbackRegion.append(feedback);
    renderList();
  }

  search.addEventListener("input", () => {
    searchText = search.value;
    renderList();
  });
  roleSelect.addEventListener("change", () => {
    roleFilter = roleSelect.value;
    renderList();
  });
  addButton.addEventListener("click", () => {
    editingId = null;
    renderForm();
  });

  view.append(heading, feedbackRegion, controls, formCard, deleteCard, listRegion);
  replaceChildren(container, view);
  render();
}
