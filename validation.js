// Reusable form field builders and validation helpers.
export const rules = {
  required: message => value => value.trim() ? "" : (message || "This field is required."),
  email: value => /^\S+@\S+\.\S+$/.test(value.trim()) ? "" : "Please enter a valid email address.",
  minLength: length => value => value.length >= length ? "" : `Use at least ${length} characters.`,
  hasNumber: value => /\d/.test(value) ? "" : "Include at least one number.",
  phone: value => /^(09|\+639)\d{9}$/.test(value.replace(/[\s-]/g, "")) ? "" : "Use this format: 09123456789.",
  matches: otherField => (value, form) => value === form.elements[otherField].value ? "" : "Passwords do not match.",
  agreed: (value, form) => form.elements.agree.checked ? "" : "Please agree before continuing."
};

export function field(name, label, type = "text", options = {}) {
  let control;
  if (type === "select") {
    control = `<select id="${name}" name="${name}">${options.options.map(item =>
      `<option value="${item}">${item}</option>`).join("")}</select>`;
  } else if (type === "textarea") {
    control = `<textarea id="${name}" name="${name}" rows="3"></textarea>`;
  } else {
    control = `<input id="${name}" name="${name}" type="${type}" autocomplete="${options.autocomplete || "off"}" ${options.value ? `value="${options.value}"` : ""}>`;
  }
  return `<div class="form-field">
    <label for="${name}">${label}</label>
    ${control}
    <small class="form-error" data-error="${name}" id="${name}-error"></small>
  </div>`;
}

export function setupForm(form, validationRules, onValidSubmit) {
  const touched = new Set();

  const showError = (name, message) => {
    const fieldElement = form.elements[name];
    const errorElement = form.querySelector(`[data-error="${name}"]`);
    if (errorElement) errorElement.textContent = message;
    if (fieldElement) fieldElement.setAttribute("aria-invalid", message ? "true" : "false");
    return message;
  };

  const validate = name => {
    const fieldElement = form.elements[name];
    for (const validator of validationRules[name]) {
      const message = validator(fieldElement.type === "checkbox" ? fieldElement.checked ? "yes" : "" : fieldElement.value, form);
      if (message) return showError(name, message);
    }
    return showError(name, "");
  };

  Object.keys(validationRules).forEach(name => {
    const element = form.elements[name];
    if (element) element.setAttribute("aria-describedby", `${name}-error`);
  });

  form.addEventListener("blur", event => {
    const name = event.target.name;
    if (name in validationRules) {
      touched.add(name);
      validate(name);
    }
  }, true);

  form.addEventListener("input", event => {
    const name = event.target.name;
    if (touched.has(name)) validate(name);
  });

  form.addEventListener("change", event => {
    const name = event.target.name;
    if (touched.has(name)) validate(name);
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    let firstInvalid = null;

    Object.keys(validationRules).forEach(name => {
      touched.add(name);
      if (validate(name) && !firstInvalid) firstInvalid = name;
    });

    if (firstInvalid) {
      form.elements[firstInvalid].focus();
      return;
    }

    const button = form.querySelector('[type="submit"]');
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Please wait...";

    try {
      await onValidSubmit(Object.fromEntries(new FormData(form)), showError);
    } finally {
      button.disabled = false;
      button.textContent = originalText;
    }
  });
}
