import test from "node:test";
import assert from "node:assert/strict";
import {
  addMember,
  deleteMemberWithAccount,
  saveMemberWithAccount
} from "../../js/services/team-member-storage.js";
import {
  ACCOUNT_STORAGE_KEY,
  AUTH_SESSION_STORAGE_KEY
} from "../../js/modules/auth-domain.js";
import { PROJECT_STORAGE_KEY } from "../../js/modules/project-domain.js";
import {
  TASK_ACTIVITY_STORAGE_KEY,
  TASK_STORAGE_KEY
} from "../../js/services/task-storage.js";

const MEMBER_STORAGE_KEY = "teamflow.team-members";
const credential = {
  formatVersion: 1,
  algorithm: "PBKDF2",
  digest: "SHA-256",
  iterations: 600000,
  salt: "AAAAAAAAAAAAAAAAAAAAAA==",
  verifier: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
};

function createStorage(entries = {}) {
  const values = new Map(Object.entries(entries)
    .map(([key, value]) => [key, JSON.stringify(value)]));
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
    removeItem(key) {
      values.delete(key);
    },
    values
  };
}

function fixture() {
  const admin = {
    id: "admin-account",
    name: "Alex Admin",
    email: "alex@example.com",
    role: "Admin",
    memberId: "admin-member",
    credential: { ...credential },
    createdAt: "2026-12-14T10:00:00.000Z"
  };
  const target = {
    id: "target-account",
    name: "Jamie Member",
    email: "jamie@example.com",
    role: "Team Member",
    memberId: "target-member",
    credential: { ...credential, salt: "AQEBAQEBAQEBAQEBAQEBAQ==" },
    createdAt: "2026-12-14T10:00:00.000Z"
  };
  const members = [
    { id: admin.memberId, name: admin.name, email: admin.email, role: admin.role },
    { id: target.memberId, name: target.name, email: target.email, role: target.role }
  ];
  const projects = [{
    id: "p1",
    name: "Website",
    description: "",
    startDate: "",
    deadline: "",
    status: "Active",
    projectManagerId: target.memberId,
    memberIds: [admin.memberId, target.memberId],
    updatedAt: "2026-12-14T10:00:00.000Z"
  }];
  const tasks = [{
    id: "t1",
    title: "Build page",
    description: "",
    projectId: "p1",
    assigneeId: target.memberId,
    priority: "Medium",
    deadline: "",
    status: "To Do",
    createdAt: "2026-12-14T10:00:00.000Z",
    updatedAt: "2026-12-14T10:00:00.000Z"
  }];
  const actor = { account: admin, member: members[0] };
  return {
    admin,
    target,
    members,
    projects,
    tasks,
    actor,
    storage: createStorage({
      [ACCOUNT_STORAGE_KEY]: [admin, target],
      [AUTH_SESSION_STORAGE_KEY]: [{ accountId: admin.id, issuedAt: admin.createdAt }],
      [MEMBER_STORAGE_KEY]: members,
      [PROJECT_STORAGE_KEY]: projects,
      [TASK_STORAGE_KEY]: tasks,
      [TASK_ACTIVITY_STORAGE_KEY]: []
    })
  };
}

function read(storage, key) {
  return JSON.parse(storage.getItem(key) || "[]");
}

test("adding a member requires the current Admin session and preserves account records", () => {
  const data = fixture();
  const candidate = {
    id: "new-member",
    name: "Taylor New",
    email: "taylor@example.com",
    role: "Team Member"
  };
  const denied = addMember(data.storage, candidate, { account: data.target });
  assert.equal(denied.ok, false);
  const added = addMember(data.storage, candidate, data.actor);
  assert.equal(added.ok, true, added.error);
  assert.equal(read(data.storage, MEMBER_STORAGE_KEY).length, 3);
  assert.equal(read(data.storage, ACCOUNT_STORAGE_KEY).length, 2);
});

test("linked member edits update account identity and role while preserving member ID", () => {
  const data = fixture();
  const result = saveMemberWithAccount(data.storage, {
    id: data.target.memberId,
    name: "Jamie Lee",
    email: " JAMIE.LEE@example.com ",
    role: "Project Manager"
  }, data.actor);
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(read(data.storage, MEMBER_STORAGE_KEY)[1], {
    id: data.target.memberId,
    name: "Jamie Lee",
    email: "jamie.lee@example.com",
    role: "Project Manager"
  });
  const updated = read(data.storage, ACCOUNT_STORAGE_KEY)[1];
  assert.equal(updated.memberId, data.target.memberId);
  assert.equal(updated.name, "Jamie Lee");
  assert.equal(updated.email, "jamie.lee@example.com");
  assert.equal(updated.role, "Project Manager");
});

test("duplicate email, non-admin edit, and final Admin demotion are denied without changes", () => {
  const data = fixture();
  const before = [...data.storage.values];
  const duplicate = saveMemberWithAccount(data.storage, {
    ...data.members[1],
    email: data.admin.email
  }, data.actor);
  assert.equal(duplicate.ok, false);
  assert.equal(data.storage.values.get(ACCOUNT_STORAGE_KEY), before.find(([key]) => key === ACCOUNT_STORAGE_KEY)[1]);

  const nonAdmin = saveMemberWithAccount(data.storage, {
    ...data.members[1],
    name: "Changed"
  }, { account: data.target });
  assert.equal(nonAdmin.ok, false);

  const lastAdminStorage = createStorage({
    [ACCOUNT_STORAGE_KEY]: [data.admin],
    [AUTH_SESSION_STORAGE_KEY]: [{ accountId: data.admin.id, issuedAt: data.admin.createdAt }],
    [MEMBER_STORAGE_KEY]: [data.members[0]]
  });
  const demotion = saveMemberWithAccount(lastAdminStorage, {
    ...data.members[0],
    role: "Team Member"
  }, data.actor);
  const deletion = deleteMemberWithAccount(lastAdminStorage, data.members[0].id, data.actor);
  assert.equal(demotion.ok, false);
  assert.equal(deletion.ok, false);
  assert.equal(read(lastAdminStorage, ACCOUNT_STORAGE_KEY).length, 1);
});

test("deleting a linked member atomically reconciles account, session, project, task, and activity data", () => {
  const data = fixture();
  const targetAdmin = { ...data.target, role: "Admin" };
  const targetMember = { ...data.members[1], role: "Admin" };
  data.storage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify([data.admin, targetAdmin]));
  data.storage.setItem(MEMBER_STORAGE_KEY, JSON.stringify([data.members[0], targetMember]));
  data.storage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify([{
    accountId: targetAdmin.id,
    issuedAt: targetAdmin.createdAt
  }]));
  const result = deleteMemberWithAccount(data.storage, data.target.memberId, {
    account: targetAdmin,
    member: targetMember
  });
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(read(data.storage, ACCOUNT_STORAGE_KEY).map((item) => item.id), [data.admin.id]);
  assert.deepEqual(read(data.storage, AUTH_SESSION_STORAGE_KEY), []);
  assert.equal(result.invalidatedAccountId, data.target.id);
  assert.deepEqual(read(data.storage, MEMBER_STORAGE_KEY).map((item) => item.id), [data.admin.memberId]);
  const [project] = read(data.storage, PROJECT_STORAGE_KEY);
  assert.equal(project.projectManagerId, "");
  assert.deepEqual(project.memberIds, [data.admin.memberId]);
  assert.equal(read(data.storage, TASK_STORAGE_KEY)[0].assigneeId, "");
  assert.equal(read(data.storage, TASK_ACTIVITY_STORAGE_KEY)[0].action, "assignee_cleared");
});

test("member deletion rolls back every related key when a coordinated write fails", () => {
  const data = fixture();
  const before = new Map(data.storage.values);
  const setItem = data.storage.setItem.bind(data.storage);
  data.storage.setItem = (key, value) => {
    if (key === TASK_ACTIVITY_STORAGE_KEY) throw new Error("quota exceeded");
    setItem(key, value);
  };
  const result = deleteMemberWithAccount(data.storage, data.target.memberId, data.actor);
  assert.equal(result.ok, false);
  for (const [key, value] of before) {
    assert.equal(data.storage.getItem(key), value);
  }
});
