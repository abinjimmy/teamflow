import { loadArray, saveArray, saveArrays } from "./storage.js";
import {
  MEMBER_STORAGE_KEY,
  prepareRegistrationMember
} from "./team-member-storage.js";
import {
  ACCOUNT_STORAGE_KEY,
  AUTH_SESSION_STORAGE_KEY,
  normalizeAccount,
  normalizeAccounts,
  normalizeCredential,
  normalizeSession,
  normalizeSessions,
  validateRegistrationInput
} from "../modules/auth-domain.js";
import { normalizeEmail, normalizeMember } from "../modules/team-member-domain.js";

const PBKDF2_ITERATIONS = 600000;
const SALT_BYTES = 16;
const VERIFIER_BITS = 256;
const ENCODER = new TextEncoder();

function cryptoAvailable(cryptoApi) {
  return Boolean(cryptoApi?.getRandomValues &&
    cryptoApi?.subtle?.importKey &&
    cryptoApi?.subtle?.deriveBits);
}

function requireCrypto(cryptoApi) {
  if (!cryptoAvailable(cryptoApi)) {
    throw new Error("Web Crypto is unavailable. Open TeamFlow from HTTPS or localhost and try again.");
  }
}

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach((value) => {
    binary += String.fromCharCode(value);
  });
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function createId(prefix, cryptoApi) {
  if (typeof cryptoApi.randomUUID === "function") {
    return `${prefix}-${cryptoApi.randomUUID()}`;
  }
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  return `${prefix}-${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function readAccounts(storage) {
  const loaded = loadArray(storage, ACCOUNT_STORAGE_KEY);
  if (!loaded.ok) return loaded;
  const accounts = normalizeAccounts(loaded.value);
  return accounts
    ? { ok: true, value: accounts }
    : { ok: false, error: "Saved account data is invalid. Restore or remove the invalid account records before continuing." };
}

function readMembers(storage) {
  const loaded = loadArray(storage, MEMBER_STORAGE_KEY);
  if (!loaded.ok) return loaded;
  const members = loaded.value.map(normalizeMember);
  if (members.some((member) => !member)) {
    return { ok: false, error: "Saved team member data is invalid. Correct it before using authentication." };
  }
  const ids = members.map((member) => member.id);
  if (new Set(ids).size !== ids.length) {
    return { ok: false, error: "Saved team member IDs are duplicated. Correct them before using authentication." };
  }
  return { ok: true, value: members };
}

function readSessions(storage) {
  const loaded = loadArray(storage, AUTH_SESSION_STORAGE_KEY);
  if (!loaded.ok) return loaded;
  const sessions = normalizeSessions(loaded.value);
  return sessions
    ? { ok: true, value: sessions }
    : { ok: false, error: "Saved session data is invalid and cannot be trusted." };
}

function validateAccountMemberLinks(accounts, members) {
  for (const account of accounts) {
    const linked = members.filter((member) => member.id === account.memberId);
    const sameEmail = members.filter((member) =>
      normalizeEmail(member.email) === account.email);
    if (linked.length !== 1 || sameEmail.length !== 1 ||
        linked[0].name !== account.name ||
        linked[0].email !== account.email ||
        linked[0].role !== account.role ||
        linked[0].id !== sameEmail[0].id) {
      return {
        ok: false,
        error: `Account data for ${account.email} does not match exactly one team member. Correct the linked records before continuing.`
      };
    }
  }
  return { ok: true };
}

function loadAuthState(storage) {
  const accounts = readAccounts(storage);
  if (!accounts.ok) return accounts;
  const members = readMembers(storage);
  if (!members.ok) return members;
  const sessions = readSessions(storage);
  if (!sessions.ok) return sessions;
  const links = validateAccountMemberLinks(accounts.value, members.value);
  if (!links.ok) return links;
  return {
    ok: true,
    accounts: accounts.value,
    members: members.value,
    sessions: sessions.value
  };
}

function principalFor(account, members) {
  const member = members.find((item) => item.id === account.memberId);
  if (!member || member.name !== account.name ||
      member.email !== account.email || member.role !== account.role) {
    return null;
  }
  return { account, member };
}

function clearUntrustedSession(storage, message) {
  const cleared = saveArray(storage, AUTH_SESSION_STORAGE_KEY, []);
  return cleared.ok
    ? { ok: false, error: message }
    : { ok: false, error: `${message} ${cleared.error}` };
}

export async function deriveCredential(password, cryptoApi = globalThis.crypto) {
  if (typeof password !== "string") {
    throw new TypeError("Password must be text.");
  }
  requireCrypto(cryptoApi);
  const salt = new Uint8Array(SALT_BYTES);
  cryptoApi.getRandomValues(salt);
  const key = await cryptoApi.subtle.importKey(
    "raw",
    ENCODER.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await cryptoApi.subtle.deriveBits({
    name: "PBKDF2",
    hash: "SHA-256",
    salt,
    iterations: PBKDF2_ITERATIONS
  }, key, VERIFIER_BITS);
  return {
    formatVersion: 1,
    algorithm: "PBKDF2",
    digest: "SHA-256",
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    verifier: bytesToBase64(new Uint8Array(bits))
  };
}

export async function verifyPassword(password, credential, cryptoApi = globalThis.crypto) {
  if (typeof password !== "string") return false;
  const normalized = normalizeCredential(credential);
  if (!normalized) return false;
  requireCrypto(cryptoApi);
  const key = await cryptoApi.subtle.importKey(
    "raw",
    ENCODER.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await cryptoApi.subtle.deriveBits({
    name: "PBKDF2",
    hash: normalized.digest,
    salt: base64ToBytes(normalized.salt),
    iterations: normalized.iterations
  }, key, VERIFIER_BITS);
  const actual = new Uint8Array(bits);
  const expected = base64ToBytes(normalized.verifier);
  let difference = actual.length ^ expected.length;
  for (let index = 0; index < Math.min(actual.length, expected.length); index += 1) {
    difference |= actual[index] ^ expected[index];
  }
  return difference === 0;
}

export async function registerAccount(
  storage,
  input,
  cryptoApi = globalThis.crypto
) {
  const initial = loadAuthState(storage);
  if (!initial.ok) return initial;
  const validation = validateRegistrationInput(input, initial.accounts);
  if (!validation.ok) {
    const firstError = Object.values(validation.errors)[0];
    return { ok: false, ...validation, error: firstError };
  }

  let credential;
  try {
    credential = await deriveCredential(validation.value.password, cryptoApi);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error
        ? error.message
        : "Password verification could not be prepared. Check browser support and try again."
    };
  }

  const latest = loadAuthState(storage);
  if (!latest.ok) return latest;
  const latestValidation = validateRegistrationInput(input, latest.accounts);
  if (!latestValidation.ok) {
    const firstError = Object.values(latestValidation.errors)[0];
    return { ok: false, ...latestValidation, error: firstError };
  }

  const role = latest.accounts.length === 0 ? "Admin" : "Team Member";
  const memberResult = prepareRegistrationMember(latest.members, {
    name: latestValidation.value.name,
    email: latestValidation.value.email,
    role,
    createId: () => createId("member", cryptoApi)
  });
  if (!memberResult.ok) return memberResult;
  const { member, nextMembers } = memberResult;
  const account = normalizeAccount({
    id: createId("account", cryptoApi),
    name: member.name,
    email: member.email,
    role,
    memberId: member.id,
    credential,
    createdAt: new Date().toISOString()
  });
  if (!account) {
    return { ok: false, error: "The new account could not be validated. No changes were saved." };
  }
  const session = normalizeSession({
    accountId: account.id,
    issuedAt: new Date().toISOString()
  });
  if (!session) {
    return { ok: false, error: "The new session could not be validated. No changes were saved." };
  }

  const saved = saveArrays(storage, [
    { key: ACCOUNT_STORAGE_KEY, value: [...latest.accounts, account] },
    { key: MEMBER_STORAGE_KEY, value: nextMembers },
    { key: AUTH_SESSION_STORAGE_KEY, value: [session] }
  ]);
  if (!saved.ok) return saved;
  return { ok: true, account, member, session };
}

export function getRegistrationState(storage) {
  const accounts = readAccounts(storage);
  if (!accounts.ok) return accounts;
  return { ok: true, firstAccount: accounts.value.length === 0 };
}

export async function signIn(storage, emailInput, password, cryptoApi = globalThis.crypto) {
  const state = loadAuthState(storage);
  if (!state.ok) return state;
  const email = normalizeEmail(emailInput);
  const account = state.accounts.find((item) => item.email === email);
  if (!account || typeof password !== "string") {
    return { ok: false, error: "Email or password is incorrect." };
  }
  let verified;
  try {
    verified = await verifyPassword(password, account.credential, cryptoApi);
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error
        ? error.message
        : "Sign-in could not be completed. Check browser support and try again."
    };
  }
  if (!verified) return { ok: false, error: "Email or password is incorrect." };

  const current = loadAuthState(storage);
  if (!current.ok) return current;
  const currentAccount = current.accounts.find((item) => item.id === account.id);
  const principal = currentAccount && principalFor(currentAccount, current.members);
  if (!principal) {
    return { ok: false, error: "Account details changed during sign-in. Reload and try again." };
  }
  const session = { accountId: currentAccount.id, issuedAt: new Date().toISOString() };
  const saved = saveArray(storage, AUTH_SESSION_STORAGE_KEY, [session]);
  if (!saved.ok) return saved;
  return { ok: true, principal, session };
}

export function restoreSession(storage) {
  const state = loadAuthState(storage);
  if (!state.ok) {
    if (state.error?.toLowerCase().includes("session data")) {
      return clearUntrustedSession(storage, state.error);
    }
    return state;
  }
  const session = state.sessions[0];
  if (!session) return { ok: true, principal: null };
  const account = state.accounts.find((item) => item.id === session.accountId);
  if (!account) {
    return clearUntrustedSession(
      storage,
      "The saved session refers to a missing account and has been ended."
    );
  }
  const principal = principalFor(account, state.members);
  if (!principal) {
    return clearUntrustedSession(
      storage,
      "The saved session no longer matches its team member and has been ended."
    );
  }
  return { ok: true, principal };
}

export function logout(storage) {
  const saved = saveArray(storage, AUTH_SESSION_STORAGE_KEY, []);
  return saved.ok
    ? { ok: true }
    : { ok: false, error: saved.error };
}
