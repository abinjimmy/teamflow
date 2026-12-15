import { destinations } from "../data/sample-data.js";
import { canAccessDestination } from "./auth-domain.js";
import { el, replaceChildren } from "../utils/render.js";

const DESTINATION_TITLES = {
  dashboard: "Dashboard",
  projects: "Projects",
  tasks: "Tasks",
  "team-members": "Team Members",
  reports: "Reports",
  settings: "Settings"
};

export function authorizeDestination(principal, destination) {
  if (!principal) {
    return { allowed: false, message: "Please sign in to access TeamFlow pages." };
  }
  if (!destinations.includes(destination)) {
    return { allowed: false, message: "This destination is not available." };
  }
  if (!canAccessDestination(principal, destination)) {
    return {
      allowed: false,
      message: `Your role does not have access to ${DESTINATION_TITLES[destination]}.`
    };
  }
  return { allowed: true };
}

export function initNavigation(container, onDestinationChange, access = {}) {
  const buttons = [...container.querySelectorAll("[data-destination]")];
  const validDestinations = new Set(destinations);

  function updateAccess(principal) {
    buttons.forEach((button) => {
      button.hidden = !authorizeDestination(principal, button.dataset.destination).allowed;
    });
  }

  function select(destination) {
    if (!validDestinations.has(destination)) return;
    if (access.getPrincipal) {
      const authorization = authorizeDestination(access.getPrincipal(), destination);
      if (!authorization.allowed) {
        access.onDenied?.(authorization.message);
        return;
      }
    }
    buttons.forEach((button) => {
      const active = button.dataset.destination === destination;
      button.classList.toggle("active", active);
      if (active) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });
    onDestinationChange(destination);
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => select(button.dataset.destination));
  });

  return { select, updateAccess };
}

export function renderPlaceholder(container, destination) {
  const titles = {
    projects: "Projects",
    tasks: "Tasks",
    "team-members": "Team Members",
    reports: "Reports",
    settings: "Settings"
  };
  const card = el("section", "placeholder-card");
  const copy = el("div");
  copy.append(el("h1", "", titles[destination]));
  copy.append(el("p", "", "Foundation view"));
  card.append(copy);
  replaceChildren(container, card);
}
