import { sampleData } from "./data/sample-data.js";
import { renderAuthView } from "./modules/auth-ui.js";
import { authorizeDestination, initNavigation, renderPlaceholder } from "./modules/navigation.js";
import { renderDashboard } from "./modules/dashboard.js";
import { initTopbar } from "./modules/topbar.js";
import { renderTeamMembers } from "./modules/team-members.js";
import { renderProjects } from "./modules/projects.js";
import { renderTasks } from "./modules/tasks.js";
import { el } from "./utils/render.js";
import {
  getRegistrationState,
  logout,
  restoreSession
} from "./services/auth-service.js";

const authRoot = document.querySelector("#auth-root");
const appShell = document.querySelector("#app-shell");
const mainContent = document.querySelector("#main-content");
const sidebar = document.querySelector("#sidebar");
const menuButton = document.querySelector("#menu-button");
let currentPrincipal = null;
let navigation;

const topbar = initTopbar({
  profile: { name: "", roleLabel: "" },
  notifications: []
});

function updateAuthenticatedChrome(principal) {
  const isAdmin = principal.account.role === "Admin";
  topbar.update({
    profile: {
      name: principal.member.name,
      roleLabel: principal.account.role
    },
    notifications: isAdmin ? sampleData.notifications : []
  }, {
    onLogout() {
      const result = logout(window.localStorage);
      if (result.ok) showAuth("You have been signed out.");
      return result;
    }
  });
  navigation?.updateAccess(principal);
}

function showAuth(message = "") {
  currentPrincipal = null;
  appShell.hidden = true;
  authRoot.hidden = false;
  sidebar.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  topbar.closeAll();
  navigation?.updateAccess(null);

  const registration = getRegistrationState(window.localStorage);
  renderAuthView(authRoot, {
    storage: window.localStorage,
    firstAccount: registration.ok && registration.firstAccount,
    initialMessage: message || (!registration.ok ? registration.error : ""),
    onAuthenticated: (principal, successMessage) => showAuthenticated(principal, successMessage)
  });
}

function getCurrentPrincipal() {
  const restored = restoreSession(window.localStorage);
  if (!restored.ok || !restored.principal) {
    showAuth(restored.error || "Your session has ended. Sign in to continue.");
    return null;
  }
  currentPrincipal = restored.principal;
  updateAuthenticatedChrome(currentPrincipal);
  return currentPrincipal;
}

function showAccessError(message) {
  mainContent.querySelector(".access-message")?.remove();
  const notice = el("div", "member-message error access-message", message);
  notice.setAttribute("role", "alert");
  mainContent.prepend(notice);
}

function renderDestination(destination, statusMessage = "") {
  const principal = getCurrentPrincipal();
  if (!principal) return;
  const authorization = authorizeDestination(principal, destination);
  if (!authorization.allowed) {
    showAccessError(authorization.message);
    return;
  }

  if (destination === "dashboard") {
    renderDashboard(mainContent, principal, statusMessage);
  } else if (destination === "team-members") {
    renderTeamMembers(mainContent, principal, {
      getCurrentPrincipal,
      onPrincipalChanged: (updatedPrincipal) =>
        showAuthenticated(updatedPrincipal, "Your account details were updated."),
      onSessionInvalidated: () => showAuth("Your account was removed. Sign in with an active account.")
    });
  } else if (destination === "projects") {
    renderProjects(mainContent, principal, { getCurrentPrincipal });
  } else if (destination === "tasks") {
    renderTasks(mainContent, principal, { getCurrentPrincipal });
  } else {
    renderPlaceholder(mainContent, destination);
  }
  mainContent.focus();
  sidebar.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

function showAuthenticated(principal, statusMessage = "") {
  currentPrincipal = principal;
  authRoot.hidden = true;
  appShell.hidden = false;
  updateAuthenticatedChrome(principal);
  renderDestination("dashboard", statusMessage);
}

navigation = initNavigation(
  document.querySelector("#sidebar-nav"),
  (destination) => renderDestination(destination),
  {
    getPrincipal: getCurrentPrincipal,
    onDenied: showAccessError
  }
);

menuButton.addEventListener("click", () => {
  if (appShell.hidden) return;
  const willOpen = !sidebar.classList.contains("open");
  sidebar.classList.toggle("open", willOpen);
  menuButton.setAttribute("aria-expanded", String(willOpen));
});

const restored = restoreSession(window.localStorage);
if (restored.ok && restored.principal) {
  showAuthenticated(restored.principal);
} else {
  showAuth(restored.error || "");
}
