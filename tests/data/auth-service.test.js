import test from "node:test";
import assert from "node:assert/strict";
import {
  deriveCredential,
  logout,
  restoreSession,
  signIn,
  verifyPassword
} from "../../js/services/auth-service.js";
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

test("credential derivation uses a fresh salt and verifies only the exact password", async () => {
  const first = await deriveCredential("test password");
  const second = await deriveCredential("test password");
  assert.equal(first.formatVersion, 1);
  assert.equal(first.algorithm, "PBKDF2");
  assert.equal(first.digest, "SHA-256");
  assert.equal(first.iterations, 600000);
  assert.notEqual(first.salt, second.salt);
  assert.notEqual(first.verifier, second.verifier);
  assert.equal(Object.hasOwn(first, "password"), false);
  assert.equal(await verifyPassword("test password", first), true);
  assert.equal(await verifyPassword("test Password", first), false);
});

test("sign-in, restored sessions, logout, and deleted-account invalidation work together", async () => {
  const credential = await deriveCredential("Example-Pass-123");
  const account = {
    id: "account-1",
    name: "Alex Morgan",
    email: "alex@example.com",
    role: "Admin",
    memberId: "member-1",
    credential,
    createdAt: "2026-12-14T10:00:00.000Z"
  };
  const member = {
    id: "member-1",
    name: account.name,
    email: account.email,
    role: account.role
  };
  const storage = createStorage({
    [ACCOUNT_STORAGE_KEY]: [account],
    [MEMBER_STORAGE_KEY]: [member]
  });
  const signedIn = await signIn(storage, " ALEX@EXAMPLE.COM ", "Example-Pass-123");
  assert.equal(signedIn.ok, true);
  assert.equal(signedIn.principal.account.id, account.id);
  assert.deepEqual(restoreSession(storage).principal.account.id, account.id);

  const wrongPassword = await signIn(storage, account.email, "incorrect");
  const unknownAccount = await signIn(storage, "missing@example.com", "incorrect");
  assert.equal(wrongPassword.error, unknownAccount.error);
  assert.equal(read(storage, AUTH_SESSION_STORAGE_KEY).length, 1);

  assert.deepEqual(logout(storage), { ok: true });
  assert.deepEqual(read(storage, AUTH_SESSION_STORAGE_KEY), []);
  await signIn(storage, account.email, "Example-Pass-123");
  storage.setItem(ACCOUNT_STORAGE_KEY, "[]");
  const invalidated = restoreSession(storage);
  assert.equal(invalidated.ok, false);
  assert.deepEqual(read(storage, AUTH_SESSION_STORAGE_KEY), []);
});

test("sign-in and logout report session persistence failures without success", async () => {
  const credential = await deriveCredential("Example-Pass-123");
  const account = {
    id: "account-1",
    name: "Alex Morgan",
    email: "alex@example.com",
    role: "Admin",
    memberId: "member-1",
    credential,
    createdAt: "2026-12-14T10:00:00.000Z"
  };
  const storage = createStorage({
    [ACCOUNT_STORAGE_KEY]: [account],
    [MEMBER_STORAGE_KEY]: [{
      id: account.memberId,
      name: account.name,
      email: account.email,
      role: account.role
    }]
  });
  storage.setItem = (key, value) => {
    if (key === AUTH_SESSION_STORAGE_KEY) throw new Error("quota exceeded");
    storage.values.set(key, value);
  };
  const result = await signIn(storage, account.email, "Example-Pass-123");
  assert.equal(result.ok, false);
  assert.match(result.error, /could not be saved/i);
  assert.equal(logout(storage).ok, false);
});

function read(storage, key) {
  return JSON.parse(storage.getItem(key) || "[]");
}
