(() => {
  const form = document.getElementById("accessForm");
  const emailInput = document.getElementById("accessEmail");
  const passwordInput = document.getElementById("accessPassword");
  const passwordToggle = document.getElementById("passwordToggle");
  const button = document.getElementById("accessButton");
  const feedback = document.getElementById("accessFeedback");
  let isSubmitting = false;

  if (!form) return;

  const showFeedback = (message, type = "error") => {
    if (!feedback) return;
    feedback.textContent = message;
    feedback.classList.remove("is-success", "is-error");
    feedback.classList.add(type === "success" ? "is-success" : "is-error");
    feedback.hidden = false;

    // A successful check is reflected on the password field without stealing focus.
    passwordInput.classList.toggle("is-success", type === "success");
    passwordInput.removeAttribute("aria-invalid");
    if (type === "error") {
      feedback.setAttribute("role", "alert");
    } else {
      feedback.setAttribute("role", "status");
    }
  };

  const clearFeedback = () => {
    if (!feedback) return;
    feedback.hidden = true;
    feedback.textContent = "";
    feedback.classList.remove("is-success", "is-error");
    passwordInput.classList.remove("is-success");
    passwordInput.removeAttribute("aria-invalid");
  };

  passwordToggle?.addEventListener("click", () => {
    const isVisible = passwordInput.type === "text";
    passwordInput.type = isVisible ? "password" : "text";
    passwordToggle.classList.toggle("is-visible", !isVisible);
    passwordToggle.setAttribute("aria-label", isVisible ? "Show password" : "Hide password");
  });

  // Clear stale feedback as the user edits either credential.
  emailInput?.addEventListener("input", clearFeedback);
  passwordInput?.addEventListener("input", clearFeedback);

  const getErrorMessage = (error) => {
    const messages = {
      "auth/invalid-credential": "The email or password is incorrect.",
      "auth/invalid-email": "Enter a valid email address.",
      "auth/too-many-requests": "Too many attempts. Try again later.",
    };
    return messages[error?.code] || error?.message || "Unable to sign in. Check your details and try again.";
  };

  const resolveAccessState = (user, access = {}) => {
    window.accessSessionResolved = true;
    window.dispatchEvent(new CustomEvent("accessSessionResolved", { detail: { authenticated: Boolean(user) } }));
    if (user) {
      window.location.replace("../dashboard/?resetTab=1");
      return;
    }
    if (access.authenticated && access.allowed === false && access.message) {
      showFeedback(getErrorMessage({ code: access.code, message: access.message }), "error");
    }
  };

  void window.DeliveryApp?.data?.onAuthStateChanged?.(resolveAccessState).catch(() => {
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    clearFeedback();
    isSubmitting = true;
    button.disabled = true;
    button.textContent = "Signing in…";

    try {
      await window.DeliveryApp.data.accessWithEmailAndPassword(
        emailInput.value.trim(),
        passwordInput.value
      );
      await window.DeliveryApp.data.checkDashboardAccess();
      showFeedback("Access verified.", "success");
      button.textContent = "Access verified";
      window.setTimeout(() => {
        window.location.replace("../dashboard/?resetTab=1");
      }, 700);
    } catch (error) {
      isSubmitting = false;
      button.disabled = false;
      button.textContent = "Access";
      showFeedback(getErrorMessage(error), "error");
      // Keep the user's current focus; the inline message explains what failed.
    }
  });
})();
