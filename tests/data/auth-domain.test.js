import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeAccount,
  normalizeAccounts,
  normalizeSession,
  normalizeSessions,
  canAccessDestination,
  canManageProject,
  canManageTask,
  canUpdateTaskStatus,
  filterMembersForPrincipal,
  filterProjectsForPrincipal,
  filterTasksForPrincipal,
  validateRegistrationInput
} from "../../js/modules/auth-domain.js";

const credential = {
  formatVersion: 1,
  algorithm: "PBKDF2",
  digest: "SHA-256",
  iterations: 600000,
  salt: "AAAAAAAAAAAAAAAAAAAAAA==",
  verifier: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
};

function account(overrides = {}) {
  return {
    id: "account-1",
    name: " Alex Morgan ",
    email: " Alex@Example.com ",
    role: "Admin",
    memberId: "member-1",
    credential: { ...credential },
    createdAt: "2026-12-14T10:00:00.000Z",
    ...overrides
  };
}

test("normalizeAccount returns a normalized allow-listed account record", () => {
  assert.deepEqual(normalizeAccount(account()), {
    id: "account-1",
    name: "Alex Morgan",
    email: "alex@example.com",
    role: "Admin",
    memberId: "member-1",
    credential: { ...credential },
    createdAt: "2026-12-14T10:00:00.000Z"
  });
  assert.equal(normalizeAccount({ ...account(), password: "must-not-persist" }), null);
});

test("normalizeAccount rejects invalid constrained account and credential fields", () => {
  const invalidRecords = [
    account({ id: " " }),
    account({ name: "  " }),
    account({ email: "invalid" }),
    account({ role: "Owner" }),
    account({ memberId: "" }),
    account({ credential: { ...credential, formatVersion: 2 } }),
    account({ credential: { ...credential, algorithm: "SHA-256" } }),
    account({ credential: { ...credential, digest: "SHA-1" } }),
    account({ credential: { ...credential, iterations: 1_000_000_000 } }),
    account({ credential: { ...credential, salt: "AA==" } }),
    account({ credential: { ...credential, verifier: "AA==" } }),
    account({ createdAt: "not-a-date" }),
    []
  ];
  invalidRecords.forEach((record) => assert.equal(normalizeAccount(record), null));
});

test("normalizeAccounts rejects duplicate IDs, normalized emails, or member links", () => {
  const first = account();
  assert.equal(normalizeAccounts([first, { ...account(), id: "account-2", email: "other@example.com" }]), null);
  assert.equal(normalizeAccounts([first, { ...account(), id: "account-2", memberId: "member-2" }]), null);
  assert.equal(normalizeAccounts([first, { ...account(), id: "account-2", email: "other@example.com", memberId: "member-1" }]), null);
  assert.deepEqual(normalizeAccounts([first]).map(({ email }) => email), ["alex@example.com"]);
});

test("normalizeSession and normalizeSessions validate the singleton local session", () => {
  const session = { accountId: "account-1", issuedAt: "2026-12-14T10:00:00.000Z" };
  assert.deepEqual(normalizeSession(session), session);
  assert.equal(normalizeSession({ ...session, issuedAt: "yesterday" }), null);
  assert.deepEqual(normalizeSessions([]), []);
  assert.deepEqual(normalizeSessions([session]), [session]);
  assert.equal(normalizeSessions([session, session]), null);
});

test("validateRegistrationInput normalizes identity and validates password code points exactly", () => {
  const valid = validateRegistrationInput({
    name: " Alex ",
    email: " ALEX@Example.com ",
    password: "😀1234567",
    confirmPassword: "😀1234567"
  }, []);
  assert.deepEqual(valid, {
    ok: true,
    value: { name: "Alex", email: "alex@example.com", password: "😀1234567" }
  });
  assert.equal(validateRegistrationInput({
    name: "Alex",
    email: "alex@example.com",
    password: "1234567",
    confirmPassword: "1234567"
  }, []).ok, false);
  assert.equal(validateRegistrationInput({
    name: "Alex",
    email: "alex@example.com",
    password: "12345678",
    confirmPassword: "12345679"
  }, []).errors.confirmPassword, "Passwords do not match.");
  assert.equal(validateRegistrationInput({
    name: "Alex",
    email: "ALEX@example.com",
    password: "12345678",
    confirmPassword: "12345678"
  }, [account()]).errors.email, "An account already uses this email address.");
});

test("role policy limits destinations and project/task/member visibility by scope", () => {
  const admin = { account: { role: "Admin", memberId: "admin-1" } };
  const manager = { account: { role: "Project Manager", memberId: "manager-1" } };
  const member = { account: { role: "Team Member", memberId: "member-1" } };
  const projects = [
    { id: "p1", projectManagerId: "manager-1", memberIds: ["member-1"] },
    { id: "p2", projectManagerId: "manager-2", memberIds: ["member-2"] }
  ];
  const tasks = [
    { id: "t1", projectId: "p1", assigneeId: "member-1" },
    { id: "t2", projectId: "p2", assigneeId: "member-2" }
  ];
  const members = [
    { id: "manager-1" },
    { id: "member-1" },
    { id: "member-2" }
  ];

  assert.equal(canAccessDestination(admin, "settings"), true);
  assert.equal(canAccessDestination(manager, "reports"), true);
  assert.equal(canAccessDestination(manager, "settings"), false);
  assert.equal(canAccessDestination(member, "team-members"), false);
  assert.deepEqual(filterProjectsForPrincipal(manager, projects), [projects[0]]);
  assert.deepEqual(filterProjectsForPrincipal(member, projects), [projects[0]]);
  assert.deepEqual(filterTasksForPrincipal(manager, tasks, projects), [tasks[0]]);
  assert.deepEqual(filterTasksForPrincipal(member, tasks, projects), [tasks[0]]);
  assert.deepEqual(filterMembersForPrincipal(manager, members, projects), members.slice(0, 2));
  assert.deepEqual(filterMembersForPrincipal(member, members, projects), [members[1]]);
});

test("role policy denies out-of-scope writes and restricts member status changes", () => {
  const admin = { account: { role: "Admin", memberId: "admin-1" } };
  const manager = { account: { role: "Project Manager", memberId: "manager-1" } };
  const member = { account: { role: "Team Member", memberId: "member-1" } };
  const ownedProject = { id: "p1", projectManagerId: "manager-1", memberIds: ["member-1"] };
  const otherProject = { id: "p2", projectManagerId: "manager-2", memberIds: ["member-2"] };
  const task = { id: "t1", projectId: "p1", assigneeId: "member-1", status: "In Progress" };
  const otherTask = { ...task, assigneeId: "member-2" };

  assert.equal(canManageProject(admin, otherProject), true);
  assert.equal(canManageProject(manager, ownedProject), true);
  assert.equal(canManageProject(manager, otherProject), false);
  assert.equal(canManageProject(member, ownedProject), false);
  assert.equal(canManageTask(manager, task, [ownedProject]), true);
  assert.equal(canManageTask(manager, { ...task, projectId: "p2" }, [otherProject]), false);
  assert.equal(canUpdateTaskStatus(member, task, ownedProject, "Review"), true);
  assert.equal(canUpdateTaskStatus(member, task, ownedProject, "Done"), false);
  assert.equal(canUpdateTaskStatus(member, otherTask, ownedProject, "Review"), false);
  assert.equal(canUpdateTaskStatus(member, { ...task, status: "Done" }, ownedProject, "Review"), false);
  assert.equal(canUpdateTaskStatus(manager, task, ownedProject, "Review"), true);
  assert.equal(canUpdateTaskStatus(admin, task, ownedProject, "Review"), true);
});
