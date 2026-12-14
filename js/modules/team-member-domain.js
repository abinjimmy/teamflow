export const MEMBER_ROLES = ["Admin", "Project Manager", "Team Member"];

export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function normalizeMember(member) {
  if (!member || typeof member !== "object") return null;
  const id = typeof member.id === "string" ? member.id.trim() : "";
  const name = typeof member.name === "string" ? member.name.trim() : "";
  const email = normalizeEmail(member.email);
  if (!id || !name || !isValidEmail(email) || !MEMBER_ROLES.includes(member.role)) return null;
  return { id, name, email, role: member.role };
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function validateMember(member, members, editingId = null) {
  const errors = {};
  const name = typeof member.name === "string" ? member.name.trim() : "";
  const email = normalizeEmail(member.email);
  const role = member.role;

  if (!name) errors.name = "Name is required.";
  if (!email) {
    errors.email = "Email is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address.";
  } else if (members.some((item) => item.id !== editingId &&
    normalizeEmail(item.email) === email)) {
    errors.email = "This email is already assigned to another member.";
  }
  if (!MEMBER_ROLES.includes(role)) errors.role = "Select a valid member role.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      id: editingId || member.id,
      name,
      email,
      role
    }
  };
}

export function filterMembers(members, searchText, role) {
  const query = typeof searchText === "string" ? searchText.trim().toLowerCase() : "";
  return members.filter((member) => {
    const matchesSearch = !query ||
      member.name.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query);
    const matchesRole = role === "All" || member.role === role;
    return matchesSearch && matchesRole;
  });
}
