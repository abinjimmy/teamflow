import test from "node:test";
import assert from "node:assert/strict";
import { validateProject } from "../../js/modules/project-domain.js";

const members = [{ id: "m1", name: "Alex", email: "alex@example.com", role: "Project Manager" }];

test("project edit preserves ID and allows same name", () => {
  const projects = [{ id: "p1", name: "Website" }];
  const result = validateProject({
    id: "p1", name: "Website", description: "Updated", startDate: "",
    deadline: "", status: "Active", projectManagerId: "m1", memberIds: ["m1"], updatedAt: "2026-12-14T10:00:00Z"
  }, projects, members, "p1");
  assert.equal(result.ok, true);
  assert.equal(result.value.id, "p1");
});
