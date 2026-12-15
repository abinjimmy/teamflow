import { MEMBER_ROLES, isValidEmail, normalizeEmail } from "./team-member-domain.js";
import { canTransitionTaskStatus, getAllowedTaskStatusTransitions } from "./task-domain.js";

export const ACCOUNT_STORAGE_KEY = "teamflow.accounts";
export const AUTH_SESSION_STORAGE_KEY = "teamflow.auth-session";

const DESTINATIONS_BY_ROLE = {
  Admin: ["dashboard", "projects", "tasks", "team-members", "reports", "settings"],
  "Project Manager": ["dashboard", "projects", "tasks", "team-members", "reports"],
  "Team Member": ["dashboard", "projects", "tasks"]
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isIsoDateTime(value) {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) return false;
  try {
    return new Date(value).toISOString() === value;
  } catch (error) {
    return false;
  }
}

function hasExpectedBase64Bytes(value, expectedBytes) {
  if (typeof value !== "string") return false;
  try {
    const decoded = atob(value);
    return decoded.length === expectedBytes && btoa(decoded) === value;
  } catch (error) {
    return false;
  }
}

export function normalizeCredential(credential) {
  if (!isRecord(credential) ||
      credential.formatVersion !== 1 ||
      credential.algorithm !== "PBKDF2" ||
      credential.digest !== "SHA-256" ||
      credential.iterations !== 600000 ||
      !hasExpectedBase64Bytes(credential.salt, 16) ||
      !hasExpectedBase64Bytes(credential.verifier, 32)) {
    return null;
  }
  return {
    formatVersion: credential.formatVersion,
    algorithm: credential.algorithm,
    digest: credential.digest,
    iterations: credential.iterations,
    salt: credential.salt,
    verifier: credential.verifier
  };
}

export function normalizeAccount(account) {
  if (!isRecord(account) ||
      Object.hasOwn(account, "password") ||
      Object.hasOwn(account, "confirmPassword") ||
      Object.hasOwn(account, "passwordConfirmation")) {
    return null;
  }
  const id = typeof account.id === "string" ? account.id.trim() : "";
  const name = typeof account.name === "string" ? account.name.trim() : "";
  const email = normalizeEmail(account.email);
  const memberId = typeof account.memberId === "string" ? account.memberId.trim() : "";
  const credential = normalizeCredential(account.credential);
  if (!id || !name || !isValidEmail(email) ||
      !MEMBER_ROLES.includes(account.role) || !memberId ||
      !credential || !isIsoDateTime(account.createdAt)) {
    return null;
  }
  return {
    id,
    name,
    email,
    role: account.role,
    memberId,
    credential,
    createdAt: account.createdAt
  };
}

export function normalizeAccounts(accounts) {
  if (!Array.isArray(accounts)) return null;
  const normalized = accounts.map(normalizeAccount);
  if (normalized.some((account) => !account)) return null;
  const ids = new Set();
  const emails = new Set();
  const memberIds = new Set();
  for (const account of normalized) {
    if (ids.has(account.id) || emails.has(account.email) ||
        memberIds.has(account.memberId)) {
      return null;
    }
    ids.add(account.id);
    emails.add(account.email);
    memberIds.add(account.memberId);
  }
  return normalized;
}

export function normalizeSession(session) {
  if (!isRecord(session)) return null;
  const accountId = typeof session.accountId === "string"
    ? session.accountId.trim()
    : "";
  if (!accountId || !isIsoDateTime(session.issuedAt)) return null;
  return { accountId, issuedAt: session.issuedAt };
}

export function normalizeSessions(sessions) {
  if (!Array.isArray(sessions) || sessions.length > 1) return null;
  const normalized = sessions.map(normalizeSession);
  return normalized.some((session) => !session) ? null : normalized;
}

export function validateRegistrationInput(input, accounts) {
  const errors = {};
  const name = typeof input?.name === "string" ? input.name.trim() : "";
  const email = normalizeEmail(input?.email);
  const password = typeof input?.password === "string" ? input.password : "";
  const confirmPassword = typeof input?.confirmPassword === "string"
    ? input.confirmPassword
    : "";

  if (!name) errors.name = "Name is required.";
  if (!email) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  } else if (!Array.isArray(accounts)) {
    errors.form = "Saved account data is unavailable. Try again after restoring storage.";
  } else if (accounts.some((account) => normalizeEmail(account?.email) === email)) {
    errors.email = "An account already uses this email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  } else if ([...password].length < 8) {
    errors.password = "Password must contain at least eight characters.";
  }
  if (!confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, email, password } };
}

function getAccount(principal) {
  return principal?.account || principal || null;
}

function getMemberId(principal) {
  const account = getAccount(principal);
  return typeof account?.memberId === "string" ? account.memberId : "";
}

export function canAccessDestination(principal, destination) {
  const account = getAccount(principal);
  return Boolean(DESTINATIONS_BY_ROLE[account?.role]?.includes(destination));
}

export function isProjectVisible(principal, project) {
  const account = getAccount(principal);
  if (!account || !project) return false;
  if (account.role === "Admin") return true;
  const memberId = getMemberId(principal);
  if (account.role === "Project Manager") return project.projectManagerId === memberId;
  if (account.role === "Team Member") {
    return Array.isArray(project.memberIds) && project.memberIds.includes(memberId);
  }
  return false;
}

export function isTaskVisible(principal, task, projects) {
  if (!task || !Array.isArray(projects)) return false;
  const project = projects.find((item) => item?.id === task.projectId);
  return isProjectVisible(principal, project);
}

export function canManageProject(principal, project) {
  const account = getAccount(principal);
  if (account?.role === "Admin") return true;
  return account?.role === "Project Manager" &&
    project?.projectManagerId === getMemberId(principal);
}

export function canManageTask(principal, task, projects) {
  if (!task || !Array.isArray(projects)) return false;
  const project = projects.find((item) => item?.id === task.projectId);
  const account = getAccount(principal);
  if (account?.role === "Admin") return true;
  return account?.role === "Project Manager" &&
    project?.projectManagerId === getMemberId(principal);
}

export function canViewMember(principal, member, projects) {
  const account = getAccount(principal);
  if (!account || !member) return false;
  if (account.role === "Admin") return true;
  if (account.role === "Team Member") return member.id === getMemberId(principal);
  if (account.role !== "Project Manager" || !Array.isArray(projects)) return false;
  const managedProjects = projects.filter((project) =>
    project?.projectManagerId === getMemberId(principal));
  return managedProjects.some((project) =>
    project.projectManagerId === member.id ||
    (Array.isArray(project.memberIds) && project.memberIds.includes(member.id)));
}

export function canUpdateTaskStatus(principal, task, project, nextStatus) {
  const account = getAccount(principal);
  if (!account || !task || !project ||
      !canTransitionTaskStatus(task.status, nextStatus) ||
      task.status === nextStatus) {
    return false;
  }
  if (account.role === "Admin") return true;
  if (account.role === "Project Manager") {
    return project.projectManagerId === getMemberId(principal);
  }
  return account.role === "Team Member" &&
    task.assigneeId === getMemberId(principal) &&
    isProjectVisible(principal, project) &&
    getAllowedTaskStatusTransitions(task.status).includes(nextStatus);
}

export function filterProjectsForPrincipal(principal, projects) {
  return Array.isArray(projects)
    ? projects.filter((project) => isProjectVisible(principal, project))
    : [];
}

export function filterTasksForPrincipal(principal, tasks, projects) {
  return Array.isArray(tasks)
    ? tasks.filter((task) => isTaskVisible(principal, task, projects))
    : [];
}

export function filterMembersForPrincipal(principal, members, projects) {
  return Array.isArray(members)
    ? members.filter((member) => canViewMember(principal, member, projects))
    : [];
}
