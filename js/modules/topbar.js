import { el, replaceChildren } from "../utils/render.js";
import { normalizeNotification } from "../data/sample-data.js";

function panelHeader(title) {
  const header = el("div", "panel-header");
  header.append(el("h2", "", title));
  const close = el("button", "panel-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", `Close ${title}`);
  header.append(close);
  return { header, close };
}

export function initTopbar(data) {
  const notificationButton = document.querySelector("#notification-button");
  const profileButton = document.querySelector("#profile-button");
  const notificationPanel = document.querySelector("#notification-panel");
  const profilePanel = document.querySelector("#profile-panel");
  let onLogout = null;
  const logoutFeedback = el("div", "topbar-feedback");
  logoutFeedback.setAttribute("role", "alert");
  logoutFeedback.hidden = true;

  function closeAll() {
    notificationPanel.hidden = true;
    profilePanel.hidden = true;
    notificationButton.setAttribute("aria-expanded", "false");
    profileButton.setAttribute("aria-expanded", "false");
  }

  function toggle(panel, button) {
    const willOpen = panel.hidden;
    closeAll();
    panel.hidden = !willOpen;
    button.setAttribute("aria-expanded", String(willOpen));
  }

  function update(profileData, options = {}) {
    const notifications = (profileData.notifications || [])
      .map(normalizeNotification)
      .filter(Boolean);
    const notificationHeader = panelHeader("Notifications");
    const notificationList = el("ul", "panel-list");
    if (!notifications.length) {
      notificationList.append(el("li", "", "No notifications"));
    } else {
      notifications.forEach((notification) => {
        notificationList.append(el("li", "", notification.message));
      });
    }
    replaceChildren(notificationPanel, notificationHeader.header, notificationList);

    const name = profileData.profile?.name || "TeamFlow user";
    const roleLabel = profileData.profile?.roleLabel || "Team Member";
    const profileHeader = panelHeader("Profile");
    const profileCard = el("ul", "panel-list");
    profileCard.append(el("li", "", name), el("li", "", roleLabel));
    const logout = el("button", "secondary-button logout-button", "Log out");
    logout.type = "button";
    logout.dataset.action = "logout";
    logoutFeedback.hidden = true;
    replaceChildren(profilePanel, profileHeader.header, profileCard, logoutFeedback, logout);

    document.querySelector("#profile-name").textContent = name;
    document.querySelector("#profile-role").textContent = roleLabel;
    document.querySelector("#profile-avatar").textContent =
      name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
    profileHeader.close.addEventListener("click", closeAll);
    notificationHeader.close.addEventListener("click", closeAll);
    onLogout = options.onLogout || null;
  }

  notificationButton.addEventListener("click", () => toggle(notificationPanel, notificationButton));
  profileButton.addEventListener("click", () => toggle(profilePanel, profileButton));
  profilePanel.addEventListener("click", (event) => {
    if (!event.target.closest("[data-action='logout']") || !onLogout) return;
    const result = onLogout();
    if (result && !result.ok) {
      logoutFeedback.textContent = result.error || "Log out could not be completed.";
      logoutFeedback.className = "member-message error topbar-feedback";
      logoutFeedback.hidden = false;
    }
  });

  update(data);
  return { update, closeAll };
}
