export function el(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function emptyState(label) {
  return el("div", "empty-state", `No ${label} yet`);
}

export function fallbackState(label) {
  return el("div", "fallback-state", `${label} information is unavailable`);
}

export function replaceChildren(container, ...children) {
  container.replaceChildren(...children);
}
