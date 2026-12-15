import test from "node:test";
import assert from "node:assert/strict";
import { registerAccount } from "../../js/services/auth-service.js";
import { ACCOUNT_STORAGE_KEY, AUTH_SESSION_STORAGE_KEY } from "../../js/modules/auth-domain.js";

const MEMBER_STORAGE_KEY = "teamflow.team-members";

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

function registration(name, email) {
  return {
    name,
    email,
    password: "Example-Pass-123",
    confirmPassword: "Example-Pass-123"
  };
}

function read(storage, key) {
  return JSON.parse(storage.getItem(key) || "[]");
}

test("registration creates the first Admin and exactly one linked member and session", async () => {
  const storage = createStorage();
  const result = await registerAccount(storage, registration("Alex Morgan", "alex@example.com"));
  assert.equal(result.ok, true);
  assert.equal(result.account.role, "Admin");
  assert.equal(result.account.memberId, result.member.id);
  assert.equal(result.member.role, "Admin");
  assert.equal(read(storage, ACCOUNT_STORAGE_KEY).length, 1);
  assert.equal(read(storage, MEMBER_STORAGE_KEY).length, 1);
  assert.deepEqual(read(storage, AUTH_SESSION_STORAGE_KEY), [result.session]);
  assert.equal(JSON.stringify(read(storage, ACCOUNT_STORAGE_KEY)).includes("Example-Pass-123"), false);
});

test("later registrations reuse one normalized matching member without duplicating it", async () => {
  const storage = createStorage({
    [ACCOUNT_STORAGE_KEY]: [{
      id: "admin-account",
      name: "Admin",
      email: "admin@example.com",
      role: "Admin",
      memberId: "admin-member",
      credential: {
        formatVersion: 1,
        algorithm: "PBKDF2",
        digest: "SHA-256",
        iterations: 600000,
        salt: "AAAAAAAAAAAAAAAAAAAAAA==",
        verifier: "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
      },
      createdAt: "2026-12-14T10:00:00.000Z"
    }],
    [MEMBER_STORAGE_KEY]: [
      { id: "admin-member", name: "Admin", email: "admin@example.com", role: "Admin" },
      { id: "existing-member", name: "Old Name", email: " JAMIE@example.com ", role: "Project Manager" }
    ]
  });
  const result = await registerAccount(storage, registration("Jamie Lee", "jamie@example.com"));
  assert.equal(result.ok, true);
  assert.equal(result.account.role, "Team Member");
  assert.equal(result.account.memberId, "existing-member");
  assert.equal(result.member.name, "Jamie Lee");
  assert.equal(result.member.role, "Team Member");
  assert.equal(read(storage, MEMBER_STORAGE_KEY).length, 2);
});

test("ambiguous matching members and persistence failures leave all related arrays unchanged", async () => {
  const duplicateMembers = [
    { id: "m1", name: "One", email: "alex@example.com", role: "Team Member" },
    { id: "m2", name: "Two", email: " ALEX@example.com ", role: "Team Member" }
  ];
  const ambiguousStorage = createStorage({ [MEMBER_STORAGE_KEY]: duplicateMembers });
  const ambiguous = await registerAccount(
    ambiguousStorage,
    registration("Alex", "alex@example.com")
  );
  assert.equal(ambiguous.ok, false);
  assert.match(ambiguous.error, /multiple|more than one|ambiguous/i);
  assert.deepEqual(read(ambiguousStorage, MEMBER_STORAGE_KEY), duplicateMembers);
  assert.equal(ambiguousStorage.getItem(ACCOUNT_STORAGE_KEY), null);

  const failedStorage = createStorage();
  const normalSetItem = failedStorage.setItem.bind(failedStorage);
  failedStorage.setItem = (key, value) => {
    if (key === AUTH_SESSION_STORAGE_KEY) throw new Error("quota exceeded");
    normalSetItem(key, value);
  };
  const failed = await registerAccount(
    failedStorage,
    registration("Alex", "alex@example.com")
  );
  assert.equal(failed.ok, false);
  assert.match(failed.error, /could not be saved/i);
  assert.equal(failedStorage.getItem(ACCOUNT_STORAGE_KEY), null);
  assert.equal(failedStorage.getItem(MEMBER_STORAGE_KEY), null);
  assert.equal(failedStorage.getItem(AUTH_SESSION_STORAGE_KEY), null);
});
