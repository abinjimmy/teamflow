import test from "node:test";
import assert from "node:assert/strict";
import { authorizeDestination } from "../../js/modules/navigation.js";

test("destination authorization allows permitted pages and rejects signed-out or out-of-role access", () => {
  const admin = { account: { role: "Admin", memberId: "admin-1" } };
  const manager = { account: { role: "Project Manager", memberId: "manager-1" } };
  const member = { account: { role: "Team Member", memberId: "member-1" } };

  assert.deepEqual(authorizeDestination(admin, "settings"), { allowed: true });
  assert.deepEqual(authorizeDestination(manager, "reports"), { allowed: true });
  assert.equal(authorizeDestination(manager, "settings").allowed, false);
  assert.equal(authorizeDestination(member, "team-members").allowed, false);
  assert.match(authorizeDestination(null, "dashboard").message, /sign in/i);
  assert.equal(authorizeDestination(member, "dashboard").allowed, true);
});
