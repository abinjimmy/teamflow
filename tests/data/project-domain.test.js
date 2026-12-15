import test from "node:test";
import assert from "node:assert/strict";
import {
  filterProjects,
  getProjectSummary,
  reconcileDeletedMember,
  validateProject
} from "../../js/modules/project-domain.js";

const members = [
  { id: "m1", name: "Alex", email: "alex@example.com", role: "Project Manager" },
  { id: "m2", name: "Jamie", email: "jamie@example.com", role: "Team Member" }
];

test("project name and status are required", () => {
  const result = validateProject({
    id: "p1",
    name: "",
    description: "",
    startDate: "",
    deadline: "",
    status: "Invalid",
    projectManagerId: "",
    memberIds: [],
    updatedAt: "2026-12-14T10:00:00Z"
  }, [], members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.status);
});

test("project names are unique case-insensitively", () => {
  const projects = [{ id: "p1", name: "Website" }];
  const result = validateProject({
    id: "p2",
    name: "  WEBSITE ",
    description: "",
    startDate: "",
    deadline: "",
    status: "Planned",
    projectManagerId: "",
    memberIds: [],
    updatedAt: "2026-12-14T10:00:00Z"
  }, projects, members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.name);
});

test("deadline cannot precede start date", () => {
  const result = validateProject({
    id: "p1",
    name: "Website",
    description: "",
    startDate: "2026-12-20",
    deadline: "2026-12-10",
    status: "Active",
    projectManagerId: "m1",
    memberIds: ["m2"],
    updatedAt: "2026-12-14T10:00:00Z"
  }, [], members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.deadline);
});

test("member references are valid and unique", () => {
  const result = validateProject({
    id: "p1",
    name: "Website",
    description: "",
    startDate: "",
    deadline: "",
    status: "Planned",
    projectManagerId: "m1",
    memberIds: ["m2", "m2", "missing"],
    updatedAt: "2026-12-14T10:00:00Z"
  }, [], members);
  assert.equal(result.ok, false);
  assert.ok(result.errors.memberIds);
});

test("search and status filter are combined", () => {
  const projects = [
    { id: "1", name: "Website", description: "Marketing", status: "Active" },
    { id: "2", name: "Mobile", description: "Customer app", status: "Planned" }
  ];
  assert.equal(filterProjects(projects, "marketing", "Active").length, 1);
  assert.equal(filterProjects(projects, "", "Planned").length, 1);
  assert.equal(filterProjects(projects, "missing", "All").length, 0);
});

test("dashboard summary and recent project ordering are derived", () => {
  const projects = [
    { id: "1", status: "Active", updatedAt: "2026-12-13T10:00:00Z" },
    { id: "2", status: "Completed", updatedAt: "2026-12-14T10:00:00Z" },
    { id: "3", status: "Planned", updatedAt: "2026-12-12T10:00:00Z" }
  ];
  const summary = getProjectSummary(projects);
  assert.equal(summary.total, 3);
  assert.equal(summary.active, 1);
  assert.equal(summary.completed, 1);
  assert.equal(summary.recent[0].id, "2");
});

test("deleted member references are reconciled", () => {
  const projects = [{
    id: "p1",
    name: "Website",
    projectManagerId: "m1",
    memberIds: ["m1", "m2"]
  }];
  const result = reconcileDeletedMember(projects, "m1");
  assert.equal(result.affected, 1);
  assert.equal(result.projects[0].projectManagerId, "");
  assert.deepEqual(result.projects[0].memberIds, ["m2"]);
});
