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

  const notificationHeader = panelHeader("Notifications");
  const notificationList = el("ul", "panel-list");
  const notifications = (data.notifications || [])
    .map(normalizeNotification)
    .filter(Boolean);

  if (!notifications.length) {
    notificationList.append(el("li", "", "No notifications"));
  } else {
    notifications.forEach((notification) => {
      notificationList.append(el("li", "", notification.message));
    });
  }
  replaceChildren(notificationPanel, notificationHeader.header, notificationList);

  const profileHeader = panelHeader("Profile");
  const profileCard = el("ul", "panel-list");
  profileCard.append(el("li", "", data.profile.name));
  profileCard.append(el("li", "", data.profile.roleLabel));
  replaceChildren(profilePanel, profileHeader.header, profileCard);

  document.querySelector("#profile-name").textContent = data.profile.name;
  document.querySelector("#profile-role").textContent = data.profile.roleLabel;
  document.querySelector("#profile-avatar").textContent =
    data.profile.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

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

  notificationButton.addEventListener("click", () => toggle(notificationPanel, notificationButton));
  profileButton.addEventListener("click", () => toggle(profilePanel, profileButton));
  notificationHeader.close.addEventListener("click", closeAll);
  profileHeader.close.addEventListener("click", closeAll);
}
