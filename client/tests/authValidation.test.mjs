import test from "node:test";
import assert from "node:assert/strict";
import {
  ALLOWED_SELF_REGISTER_ROLES,
  formatAuthError,
  getPasswordChecks,
  getPasswordStrength,
  isValidNepalPhone,
  validateRegisterForm,
} from "../lib/authValidation.js";

test("password checks and strength bands classify Weak, Fair, Good, Strong", () => {
  assert.deepEqual(getPasswordChecks("abc"), {
    length: false,
    caseMix: false,
    number: false,
    symbol: false,
  });

  assert.equal(getPasswordStrength("abc").labelKey, "auth.pw_label_weak");
  assert.equal(getPasswordStrength("abcdefgh").score, 1);
  assert.equal(getPasswordStrength("abcdefgh").labelKey, "auth.pw_label_weak");

  assert.equal(getPasswordStrength("Abcdefgh").score, 2);
  assert.equal(getPasswordStrength("Abcdefgh").labelKey, "auth.pw_label_fair");

  assert.equal(getPasswordStrength("Abcdef12").score, 3);
  assert.equal(getPasswordStrength("Abcdef12").labelKey, "auth.pw_label_good");

  assert.equal(getPasswordStrength("Abcdef1!").score, 4);
  assert.equal(getPasswordStrength("Abcdef1!").labelKey, "auth.pw_label_strong");
});

test("Nepal phone validation accepts optional blank and valid 98/97 numbers with +977, spaces, or dashes", () => {
  assert.equal(isValidNepalPhone(""), true);
  assert.equal(isValidNepalPhone("   "), true);
  assert.equal(isValidNepalPhone("9801122334"), true);
  assert.equal(isValidNepalPhone("9701122334"), true);
  assert.equal(isValidNepalPhone("+977-9801122334"), true);
  assert.equal(isValidNepalPhone("+977 980 112 2334"), true);
  assert.equal(isValidNepalPhone("9779712345678"), true);

  assert.equal(isValidNepalPhone("9612345678"), false);
  assert.equal(isValidNepalPhone("98011223"), false);
  assert.equal(isValidNepalPhone("invalid-phone"), false);
});

test("register form validation blocks invalid fields, mismatch, missing terms, and admin/coordinator roles", () => {
  assert.deepEqual(ALLOWED_SELF_REGISTER_ROLES, ["citizen", "volunteer"]);

  const baseValid = {
    full_name: "Anamika Limbu",
    email: "anamika@example.com",
    phone: "+977-9801122334",
    role: "citizen",
    password: "Password1!",
    confirm_password: "Password1!",
    terms: true,
  };

  assert.equal(validateRegisterForm(baseValid).isValid, true);
  assert.equal(validateRegisterForm({ ...baseValid, role: "volunteer", phone: "" }).isValid, true);

  // Admin / coordinator self-registration must never validate
  assert.equal(validateRegisterForm({ ...baseValid, role: "admin" }).isValid, false);
  assert.equal(validateRegisterForm({ ...baseValid, role: "coordinator" }).isValid, false);

  // Weak password, mismatch, unchecked terms, bad name
  assert.equal(validateRegisterForm({ ...baseValid, full_name: "A" }).isValid, false);
  assert.equal(validateRegisterForm({ ...baseValid, email: "bad-email" }).isValid, false);
  assert.equal(validateRegisterForm({ ...baseValid, password: "weak" }).isValid, false);
  assert.equal(validateRegisterForm({ ...baseValid, confirm_password: "Password2!" }).isValid, false);
  assert.equal(validateRegisterForm({ ...baseValid, terms: false }).isValid, false);
});

test("formatAuthError maps duplicate email, 429, 5xx, and network errors cleanly", () => {
  const dup = formatAuthError({ status: 400, message: "An account with this email address already exists." });
  assert.equal(dup.isEmailExists, true);
  assert.equal(dup.message, "auth.err_email_exists");

  assert.equal(formatAuthError({ status: 429 }).message, "auth.err_rate_limit");
  assert.equal(formatAuthError({ status: 503 }).message, "auth.err_server");
  assert.equal(formatAuthError({ status: 0, message: "Failed to fetch" }).message, "auth.err_network");
});
