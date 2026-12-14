import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeProject,
  normalizeTaskSummary,
  normalizeActivity,
  normalizeNotification
} from "../../js/data/sample-data.js";

test("Project Summary.name and status must be non-empty", () => {
  assert.equal(normalizeProject({ id: "p", name: "", status: "active" }), null);
  assert.equal(normalizeProject({ id: "p", name: "Project", status: "" }), null);
});

test("Project Summary.completionPercent remains within 0 through 100", () => {
  assert.equal(normalizeProject({ id: "p", name: "Project", status: "active", completionPercent: -1 }), null);
  assert.equal(normalizeProject({ id: "p", name: "Project", status: "active", completionPercent: 101 }), null);
  assert.ok(normalizeProject({ id: "p", name: "Project", status: "active", completionPercent: 50 }));
});

test("Task Summary.count must be a non-negative integer", () => {
  assert.equal(normalizeTaskSummary({ id: "t", label: "Done", count: -1 }), null);
  assert.equal(normalizeTaskSummary({ id: "t", label: "Done", count: 1.5 }), null);
  assert.ok(normalizeTaskSummary({ id: "t", label: "Done", count: 3 }));
});

test("Activity.timestamp must be a valid ISO timestamp", () => {
  assert.equal(normalizeActivity({ id: "a", description: "Updated", timestamp: "not-a-date" }), null);
  assert.ok(normalizeActivity({
    id: "a",
    description: "Updated",
    timestamp: "2026-12-14T09:30:00Z"
  }));
});

test("Notification.read must be boolean", () => {
  assert.equal(normalizeNotification({ id: "n", message: "Message", read: "false" }), null);
  assert.ok(normalizeNotification({ id: "n", message: "Message", read: false }));
});
