import test from "node:test";
import assert from "node:assert/strict";
import { validateMember } from "../../js/modules/team-member-domain.js";

test("add flow rejects required fields and duplicates", () => {
  const members = [{ id: "1", name: "Alex", email: "alex@example.com", role: "Admin" }];
  assert.equal(validateMember({ id: "2", name: "", email: "", role: "Team Member" }, members).ok, false);
  assert.equal(validateMember({ id: "2", name: "Jamie", email: "alex@example.com", role: "Team Member" }, members).ok, false);
});

test("add flow accepts a valid unique member", () => {
  const result = validateMember({ id: "2", name: "Jamie", email: "jamie@example.com", role: "Team Member" }, []);
  assert.equal(result.ok, true);
  assert.equal(result.value.email, "jamie@example.com");
});
