import { loadArray, saveArrays } from "./storage.js";
import {
  ACCOUNT_STORAGE_KEY,
  AUTH_SESSION_STORAGE_KEY,
  normalizeAccounts,
  normalizeSessions
} from "../modules/auth-domain.js";
import { normalizeEmail, normalizeMember, validateMember } from "../modules/team-member-domain.js";
import {
  normalizeProject,
  PROJECT_STORAGE_KEY,
  reconcileDeletedMember
} from "../modules/project-domain.js";
import {
  prepareMemberDeletion,
  TASK_ACTIVITY_STORAGE_KEY,
  TASK_STORAGE_KEY
} from "./task-storage.js";

export const MEMBER_STORAGE_KEY = "teamflow.team-members";

function readMembers(storage) {
  const loaded = loadArray(storage, MEMBER_STORAGE_KEY);
  if (!loaded.ok) return loaded;
  const members = loaded.value.map(normalizeMember);
  if (members.some((member) => !member)) {
    return { ok: false, error: "Saved team member data is invalid. Correct it before continuing." };
  }
  if (new Set(members.map((member) => member.id)).size !== members.length) {
    return { ok: false, error: "Saved team member IDs are duplicated. Correct them before continuing." };
  }
  return { ok: true, value: members };
}

function readAccounts(storage) {
  const loaded = loadArray(storage, ACCOUNT_STORAGE_KEY);
  if (!loaded.ok) return loaded;
  const accounts = normalizeAccounts(loaded.value);
  return accounts
    ? { ok: true, value: accounts }
    : { ok: false, error: "Saved account data is invalid. Correct it before continuing." };
}

function readSessions(storage) {
  const loaded = loadArray(storage, AUTH_SESSION_STORAGE_KEY);
  if (!loaded.ok) return loaded;
  const sessions = normalizeSessions(loaded.value);
  return sessions
    ? { ok: true, value: sessions }
    : { ok: false, error: "Saved session data is invalid. Correct it before continuing." };
}

function validateLinkedAccounts(accounts, members) {
  for (const account of accounts) {
    const linkedById = members.filter((member) => member.id === account.memberId);
    const linkedByEmail = members.filter((member) =>
      normalizeEmail(member.email) === account.email);
    if (linkedById.length !== 1 || linkedByEmail.length !== 1 ||
        linkedById[0].id !== linkedByEmail[0].id ||
        linkedById[0].name !== account.name ||
        linkedById[0].role !== account.role) {
      return {
        ok: false,
        error: `Account data for ${account.email} does not match exactly one team member. Correct the linked records first.`
      };
    }
  }
  return { ok: true };
}

function loadMemberAccountState(storage) {
  const members = readMembers(storage);
  if (!members.ok) return members;
  const accounts = readAccounts(storage);
  if (!accounts.ok) return accounts;
  const links = validateLinkedAccounts(accounts.value, members.value);
  if (!links.ok) return links;
  return { ok: true, members: members.value, accounts: accounts.value };
}

function authorizeAdmin(storage, state, principal) {
  const sessions = readSessions(storage);
  if (!sessions.ok) return sessions;
  const session = sessions.value[0];
  if (!session) return { ok: false, error: "Sign in as an Admin before managing team members." };
  const account = state.accounts.find((item) => item.id === session.accountId);
  const member = account && state.members.find((item) => item.id === account.memberId);
  if (!account || account.role !== "Admin" || !member ||
      member.name !== account.name || member.email !== account.email ||
      member.role !== account.role ||
      (principal?.account?.id && principal.account.id !== account.id)) {
    return { ok: false, error: "Only the current Admin account can manage team members." };
  }
  return { ok: true, sessions: sessions.value, principal: { account, member } };
}

export function prepareRegistrationMember(members, {
  name,
  email,
  role,
  createId
}) {
  if (!Array.isArray(members) || typeof createId !== "function") {
    return { ok: false, error: "Registration member data is invalid." };
  }
  const normalizedEmail = normalizeEmail(email);
  const matches = members.filter((member) =>
    normalizeEmail(member?.email) === normalizedEmail);
  if (matches.length > 1) {
    return {
      ok: false,
      error: "Multiple team member records use this email. Resolve the duplicate records before registering."
    };
  }
  const member = matches.length === 1
    ? { ...matches[0], name, email: normalizedEmail, role }
    : { id: createId(), name, email: normalizedEmail, role };
  const nextMembers = matches.length === 1
    ? members.map((item) => item.id === member.id ? member : item)
    : [...members, member];
  return { ok: true, member, nextMembers, reused: matches.length === 1 };
}

export function addMember(storage, candidate, principal) {
  const state = loadMemberAccountState(storage);
  if (!state.ok) return state;
  const authorization = authorizeAdmin(storage, state, principal);
  if (!authorization.ok) return authorization;
  const validation = validateMember(candidate, state.members);
  if (!validation.ok) {
    return {
      ok: false,
      error: "Please correct the highlighted member details.",
      errors: validation.errors
    };
  }
  const nextMembers = [...state.members, validation.value];
  const saved = saveArrays(storage, [
    { key: MEMBER_STORAGE_KEY, value: nextMembers },
    { key: ACCOUNT_STORAGE_KEY, value: state.accounts }
  ]);
  if (!saved.ok) return saved;
  return { ok: true, member: validation.value };
}

export function saveMemberWithAccount(storage, candidate, principal) {
  const state = loadMemberAccountState(storage);
  if (!state.ok) return state;
  const authorization = authorizeAdmin(storage, state, principal);
  if (!authorization.ok) return authorization;
  const existing = state.members.find((member) => member.id === candidate?.id);
  if (!existing) return { ok: false, error: "This team member no longer exists." };

  const validation = validateMember(candidate, state.members, existing.id);
  if (!validation.ok) {
    return {
      ok: false,
      error: "Please correct the highlighted member details.",
      errors: validation.errors
    };
  }
  const nextMember = validation.value;
  const linkedAccount = state.accounts.find((account) => account.memberId === existing.id);
  const nextAccounts = linkedAccount
    ? state.accounts.map((account) => account.memberId === existing.id
        ? {
            ...account,
            name: nextMember.name,
            email: nextMember.email,
            role: nextMember.role
          }
        : account)
    : state.accounts;
  if (linkedAccount?.role === "Admin" &&
      nextMember.role !== "Admin" &&
      state.accounts.filter((account) => account.role === "Admin").length === 1) {
    return { ok: false, error: "The last Admin cannot be demoted." };
  }
  if (!normalizeAccounts(nextAccounts)) {
    return {
      ok: false,
      error: "This email or role conflicts with a registered account. No changes were saved."
    };
  }

  const nextMembers = state.members.map((member) =>
    member.id === existing.id ? nextMember : member);
  const saved = saveArrays(storage, [
    { key: MEMBER_STORAGE_KEY, value: nextMembers },
    { key: ACCOUNT_STORAGE_KEY, value: nextAccounts }
  ]);
  if (!saved.ok) return saved;
  return { ok: true, member: nextMember, account: nextAccounts.find((item) => item.memberId === existing.id) || null };
}

export function deleteMemberWithAccount(storage, memberId, principal) {
  const state = loadMemberAccountState(storage);
  if (!state.ok) return state;
  const authorization = authorizeAdmin(storage, state, principal);
  if (!authorization.ok) return authorization;
  const member = state.members.find((item) => item.id === memberId);
  if (!member) return { ok: false, error: "This team member no longer exists." };

  const linkedAccount = state.accounts.find((account) => account.memberId === memberId);
  if (linkedAccount?.role === "Admin" &&
      state.accounts.filter((account) => account.role === "Admin").length === 1) {
    return { ok: false, error: "The last Admin cannot be deleted." };
  }
  const projectsLoaded = loadArray(storage, PROJECT_STORAGE_KEY);
  if (!projectsLoaded.ok) return projectsLoaded;
  const projects = projectsLoaded.value.map((project) =>
    normalizeProject(project, state.members));
  if (projects.some((project) => !project)) {
    return { ok: false, error: "Saved project data contains invalid records; fix it before deleting this member." };
  }

  const nextMembers = state.members.filter((item) => item.id !== memberId);
  const projectReconciliation = reconcileDeletedMember(projects, memberId);
  const taskReconciliation = prepareMemberDeletion(
    storage,
    projectReconciliation.projects,
    memberId
  );
  if (!taskReconciliation.ok) return taskReconciliation;
  const nextAccounts = linkedAccount
    ? state.accounts.filter((account) => account.id !== linkedAccount.id)
    : state.accounts;
  const nextSessions = linkedAccount
    ? authorization.sessions.filter((session) => session.accountId !== linkedAccount.id)
    : authorization.sessions;
  const saved = saveArrays(storage, [
    { key: MEMBER_STORAGE_KEY, value: nextMembers },
    { key: PROJECT_STORAGE_KEY, value: taskReconciliation.projects },
    { key: TASK_STORAGE_KEY, value: taskReconciliation.tasks },
    { key: TASK_ACTIVITY_STORAGE_KEY, value: taskReconciliation.activities },
    { key: ACCOUNT_STORAGE_KEY, value: nextAccounts },
    { key: AUTH_SESSION_STORAGE_KEY, value: nextSessions }
  ]);
  if (!saved.ok) return saved;
  return {
    ok: true,
    members: nextMembers,
    projects: taskReconciliation.projects,
    tasks: taskReconciliation.tasks,
    activities: taskReconciliation.activities,
    clearedAssignees: taskReconciliation.clearedAssignees,
    timestamp: taskReconciliation.timestamp,
    invalidatedAccountId: linkedAccount?.id || ""
  };
}
