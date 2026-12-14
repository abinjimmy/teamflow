import { destinations } from "../data/sample-data.js";
import { el, replaceChildren } from "../utils/render.js";

export function initNavigation(container, onDestinationChange) {
  const buttons = [...container.querySelectorAll("[data-destination]")];
  const validDestinations = new Set(destinations);

  function select(destination) {
    if (!validDestinations.has(destination)) return;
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

  return { select };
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
