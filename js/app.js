import { sampleData } from "./data/sample-data.js";
import { initNavigation, renderPlaceholder } from "./modules/navigation.js";
import { renderDashboard } from "./modules/dashboard.js";
import { initTopbar } from "./modules/topbar.js";
import { renderTeamMembers } from "./modules/team-members.js";

const mainContent = document.querySelector("#main-content");
const sidebar = document.querySelector("#sidebar");
const menuButton = document.querySelector("#menu-button");

initTopbar(sampleData);

const navigation = initNavigation(document.querySelector("#sidebar-nav"), (destination) => {
  if (destination === "dashboard") {
    renderDashboard(mainContent, sampleData);
  } else if (destination === "team-members") {
    renderTeamMembers(mainContent);
  } else {
    renderPlaceholder(mainContent, destination);
  }
  sidebar.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
});

menuButton.addEventListener("click", () => {
  const willOpen = !sidebar.classList.contains("open");
  sidebar.classList.toggle("open", willOpen);
  menuButton.setAttribute("aria-expanded", String(willOpen));
});

renderDashboard(mainContent, sampleData);
