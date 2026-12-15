import { getRegistrationState, registerAccount, signIn } from "../services/auth-service.js";
import { el, replaceChildren } from "../utils/render.js";

const LEARNING_NOTICE =
  "Learning demo only—not real security. Accounts and data are stored in this browser. Do not use sensitive information.";

function createField(name, labelText, type, value, autoComplete) {
  const field = el("div", "auth-field");
  const label = el("label", "", labelText);
  const input = el("input");
  input.id = `auth-${name}`;
  input.name = name;
  input.type = type;
  input.required = true;
  input.autocomplete = autoComplete;
  input.value = value || "";
  if (name === "password" || name === "confirmPassword") input.minLength = 8;
  label.htmlFor = input.id;
  field.append(label, input);
  return { field, input };
}

function setFieldErrors(fields, errors) {
  Object.entries(fields).forEach(([name, { field, input }]) => {
    field.querySelector(".field-error")?.remove();
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    if (!errors[name]) return;
    const error = el("span", "field-error", errors[name]);
    error.id = `${input.id}-error`;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", error.id);
    field.append(error);
  });
}

export function renderAuthView(container, {
  storage = window.localStorage,
  firstAccount = false,
  initialMessage = "",
  onAuthenticated = () => {}
} = {}) {
  let mode = firstAccount ? "register" : "login";

  function render() {
    const view = el("section", "auth-view");
    const card = el("article", "auth-card");
    const brand = el("div", "auth-brand");
    brand.append(el("span", "brand-mark", "TF"), el("span", "", "TeamFlow"));
    card.append(brand);

    const heading = el("h1", "", mode === "register"
      ? firstAccount ? "Create the first Admin account" : "Create your account"
      : "Sign in to TeamFlow");
    const description = el("p", "auth-description",
      mode === "register"
        ? firstAccount
          ? "Your first account will be the TeamFlow Admin."
          : "New self-registered accounts receive the Team Member role."
        : "Use your TeamFlow account to continue.");
    card.append(heading, description);

    const feedback = el("div", "auth-feedback");
    feedback.setAttribute("aria-live", "polite");
    if (initialMessage) {
      feedback.textContent = initialMessage;
      feedback.setAttribute("role", "alert");
      feedback.classList.add("error");
    }

    const form = el("form", "auth-form");
    form.noValidate = true;
    const fields = {};
    if (mode === "register") {
      fields.name = createField("name", "Name", "text", "", "name");
    }
    fields.email = createField("email", "Email", "email", "", "username");
    fields.password = createField("password", "Password", "password", "",
      mode === "register" ? "new-password" : "current-password");
    if (mode === "register") {
      fields.confirmPassword = createField(
        "confirmPassword",
        "Confirm password",
        "password",
        "",
        "new-password"
      );
    }
    Object.values(fields).forEach(({ field }) => form.append(field));

    const actions = el("div", "auth-actions");
    const submit = el("button", "primary-button", mode === "register" ? "Create account" : "Sign in");
    submit.type = "submit";
    actions.append(submit);
    form.append(feedback, actions);

    const switchButton = el("button", "auth-switch",
      mode === "register" ? "Already have an account? Sign in" : "New to TeamFlow? Create an account");
    switchButton.type = "button";
    switchButton.addEventListener("click", () => {
      const state = getRegistrationState(storage);
      if (!state.ok) {
        feedback.textContent = state.error;
        feedback.setAttribute("role", "alert");
        feedback.className = "auth-feedback error";
        return;
      }
      firstAccount = state.firstAccount;
      mode = mode === "register" ? "login" : "register";
      initialMessage = "";
      render();
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setFieldErrors(fields, {});
      feedback.textContent = mode === "register"
        ? "Securing your password and creating your account..."
        : "Checking your account...";
      feedback.setAttribute("role", "status");
      feedback.className = "auth-feedback pending";
      submit.disabled = true;
      switchButton.disabled = true;
      submit.textContent = mode === "register" ? "Creating account..." : "Signing in...";

      const values = Object.fromEntries(
        Object.entries(fields).map(([name, { input }]) => [name, input.value])
      );
      let result;
      try {
        result = mode === "register"
          ? await registerAccount(storage, values)
          : await signIn(storage, values.email, values.password);
      } catch (error) {
        result = {
          ok: false,
          error: error instanceof Error
            ? error.message
            : "Authentication could not be completed. Check browser support and try again."
        };
      }
      submit.disabled = false;
      switchButton.disabled = false;
      submit.textContent = mode === "register" ? "Create account" : "Sign in";

      if (!result.ok) {
        setFieldErrors(fields, result.errors || {});
        feedback.textContent = result.error || "Authentication could not be completed. Try again.";
        feedback.setAttribute("role", "alert");
        feedback.className = "auth-feedback error";
        return;
      }

      if (mode === "register") {
        onAuthenticated(
          { account: result.account, member: result.member },
          "Account created successfully."
        );
      } else {
        onAuthenticated(result.principal, "Signed in successfully.");
      }
    });

    const notice = el("p", "auth-notice", LEARNING_NOTICE);
    notice.setAttribute("role", "note");
    card.append(form, switchButton, notice);
    view.append(card);
    replaceChildren(container, view);
    (fields.name?.input || fields.email.input).focus();
  }

  render();
}
