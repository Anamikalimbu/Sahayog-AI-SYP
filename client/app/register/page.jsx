"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import {
  ALLOWED_SELF_REGISTER_ROLES,
  REGISTER_FIELD_ORDER,
  formatAuthError,
  getPasswordStrength,
  validateRegisterField,
  validateRegisterForm,
} from "@/lib/authValidation";
import { AlertCircle, ArrowRight, PhoneCall, ShieldAlert } from "lucide-react";
import AuthSidePanel, { AuthMobileHeader } from "@/components/auth/AuthSidePanel";
import FormAlert from "@/components/auth/FormAlert";
import RoleSelector from "@/components/auth/RoleSelector";
import PasswordField from "@/components/auth/PasswordField";
import GoogleAuthModal, { GoogleLogoIcon } from "@/components/auth/GoogleAuthModal";
import {
  AUTH_CARD_CLASS,
  AUTH_ERROR_SLOT,
  AUTH_ERROR_TEXT,
  AUTH_GOOGLE_BTN,
  AUTH_INPUT_BASE,
  AUTH_INPUT_ERROR,
  AUTH_INPUT_NORMAL,
  AUTH_LABEL_CLASS,
  AUTH_PAGE_WRAPPER,
  AUTH_PRIMARY_BTN,
  AUTH_RIGHT_COL,
} from "@/components/auth/authStyles";

export default function RegisterPage() {
  const { register, loginWithGoogle } = useAuth();
  const { t } = useI18n();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("citizen");
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const [skills, setSkills] = useState("");
  const [vehicleType, setVehicleType] = useState("");

  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState({ message: "", isEmailExists: false });
  const [loading, setLoading] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  const fullNameRef = useRef(null);
  const emailRef = useRef(null);
  const phoneRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);
  const termsRef = useRef(null);

  const fieldRefs = {
    full_name: fullNameRef,
    email: emailRef,
    phone: phoneRef,
    password: passwordRef,
    confirm_password: confirmPasswordRef,
    terms: termsRef,
  };

  const getFormState = (overrides = {}) => ({
    full_name: overrides.full_name ?? fullName,
    email: overrides.email ?? email,
    phone: overrides.phone ?? phone,
    role: overrides.role ?? role,
    password: overrides.password ?? password,
    confirm_password: overrides.confirm_password ?? confirmPassword,
    terms: overrides.terms ?? agreedToTerms,
  });

  const { isValid: isFormValid } = validateRegisterForm(getFormState(), t);

  const handleRoleChange = (nextRole) => {
    if (ALLOWED_SELF_REGISTER_ROLES.includes(nextRole)) {
      setRole(nextRole);
    }
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const msg = validateRegisterField(field, getFormState(), t);
    setErrors((prev) => {
      const next = { ...prev };
      if (msg) next[field] = msg;
      else delete next[field];
      return next;
    });
  };

  const handleFieldChange = (field, value, setter) => {
    setter(value);
    const nextState = getFormState({ [field]: value });

    if (touched[field]) {
      const msg = validateRegisterField(field, nextState, t);
      setErrors((prev) => {
        const next = { ...prev };
        if (msg) next[field] = msg;
        else delete next[field];
        return next;
      });
    }

    if (field === "password" && touched.confirm_password) {
      const confirmMsg = validateRegisterField("confirm_password", nextState, t);
      setErrors((prev) => {
        const next = { ...prev };
        if (confirmMsg) next.confirm_password = confirmMsg;
        else delete next.confirm_password;
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setServerError({ message: "", isEmailExists: false });

    const allTouched = REGISTER_FIELD_ORDER.reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    setTouched(allTouched);

    const { errors: validationErrors, isValid } = validateRegisterForm(getFormState(), t);
    if (!isValid) {
      setErrors(validationErrors);
      const firstInvalidKey = REGISTER_FIELD_ORDER.find((key) => validationErrors[key]);
      if (firstInvalidKey) {
        fieldRefs[firstInvalidKey]?.current?.focus();
      }
      return;
    }

    const safeRole = ALLOWED_SELF_REGISTER_ROLES.includes(role) ? role : "citizen";
    setErrors({});
    setLoading(true);
    try {
      await register({
        email: email.trim().toLowerCase(),
        full_name: fullName.trim(),
        password,
        role: safeRole,
        phone: phone.trim() || undefined,
        preferred_language: preferredLanguage,
        skills:
          safeRole === "volunteer" && skills.trim()
            ? skills.split(",").map((s) => s.trim()).filter(Boolean)
            : undefined,
        vehicle_type:
          safeRole === "volunteer" && vehicleType.trim()
            ? vehicleType.trim()
            : undefined,
      });
    } catch (err) {
      setServerError(formatAuthError(err, t));
    } finally {
      setLoading(false);
    }
  };

  const pwStrength = getPasswordStrength(password);
  const passwordLiveStatus =
    password.length > 0
      ? {
          matched: pwStrength.score === 4,
          tone: pwStrength.score <= 1 ? "danger" : "warning",
          text: `${t("auth.password_strength")}: ${t(pwStrength.labelKey)}`,
        }
      : null;

  const confirmLiveStatus =
    confirmPassword.length > 0
      ? {
          matched: password === confirmPassword,
          text:
            password === confirmPassword
              ? t("auth.pw_match")
              : t("auth.pw_mismatch"),
        }
      : null;

  return (
    <div className={AUTH_PAGE_WRAPPER}>
      {/* Mobile emergency banner */}
      <div className="lg:hidden bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold text-center flex items-center justify-center space-x-1">
        <PhoneCall className="w-3.5 h-3.5" />
        <span>In emergency call 100 / 101 / 102 first</span>
      </div>

      {/* Left Brand Panel (no demo credentials on register; shows trust points) */}
      <AuthSidePanel
        variant="register"
        showDemoCredentials={false}
        onLocaleChange={setPreferredLanguage}
      />

      {/* Right Register Form (scrolls independently when taller than screen) */}
      <div className={AUTH_RIGHT_COL}>
        <div className="my-auto w-full flex flex-col items-center">
          <AuthMobileHeader onLocaleChange={setPreferredLanguage} />

          <div className={AUTH_CARD_CLASS}>
            <div className="mb-7">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {t("auth.register_title")}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t("auth.register_subtitle")}
              </p>
            </div>

            <FormAlert
              message={serverError.message}
              showSignInLink={serverError.isEmailExists}
              onDismiss={() => setServerError({ message: "", isEmailExists: false })}
            />

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Role Selector */}
              <RoleSelector
                role={role}
                onChange={handleRoleChange}
                disabled={loading}
              />

              {/* Volunteer Approval Notice */}
              {role === "volunteer" && (
                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-md flex items-start space-x-3 text-xs text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                  <div className="min-w-0">
                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                      {t("auth.approval_required")}
                    </p>
                    <p className="mt-0.5 break-words">{t("auth.pending_notice")}</p>
                  </div>
                </div>
              )}

              {/* Full Name (Full width) */}
              <div>
                <label htmlFor="register-full-name" className={AUTH_LABEL_CLASS}>
                  {t("auth.full_name")}
                </label>
                <input
                  ref={fullNameRef}
                  id="register-full-name"
                  type="text"
                  autoComplete="name"
                  disabled={loading}
                  value={fullName}
                  onChange={(e) => handleFieldChange("full_name", e.target.value, setFullName)}
                  onBlur={() => handleBlur("full_name")}
                  aria-invalid={Boolean(errors.full_name)}
                  aria-describedby={errors.full_name ? "register-full-name-error" : undefined}
                  placeholder="e.g. Anamika Limbu"
                  className={`${AUTH_INPUT_BASE} ${
                    errors.full_name ? AUTH_INPUT_ERROR : AUTH_INPUT_NORMAL
                  }`}
                />
                <div className={AUTH_ERROR_SLOT}>
                  {errors.full_name && (
                    <p id="register-full-name-error" className={AUTH_ERROR_TEXT}>
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="break-words">{errors.full_name}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Email & Phone Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="register-email" className={AUTH_LABEL_CLASS}>
                    {t("auth.email")}
                  </label>
                  <input
                    ref={emailRef}
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    disabled={loading}
                    value={email}
                    onChange={(e) => handleFieldChange("email", e.target.value, setEmail)}
                    onBlur={() => handleBlur("email")}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "register-email-error" : undefined}
                    placeholder="anamika@example.com"
                    className={`${AUTH_INPUT_BASE} ${
                      errors.email ? AUTH_INPUT_ERROR : AUTH_INPUT_NORMAL
                    }`}
                  />
                  <div className={AUTH_ERROR_SLOT}>
                    {errors.email && (
                      <p id="register-email-error" className={AUTH_ERROR_TEXT}>
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="break-words">{errors.email}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="register-phone" className={AUTH_LABEL_CLASS}>
                    {t("auth.phone")}
                  </label>
                  <input
                    ref={phoneRef}
                    id="register-phone"
                    type="tel"
                    autoComplete="tel"
                    disabled={loading}
                    value={phone}
                    onChange={(e) => handleFieldChange("phone", e.target.value, setPhone)}
                    onBlur={() => handleBlur("phone")}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? "register-phone-error" : undefined}
                    placeholder="+977-98XXXXXXXX"
                    className={`${AUTH_INPUT_BASE} ${
                      errors.phone ? AUTH_INPUT_ERROR : AUTH_INPUT_NORMAL
                    }`}
                  />
                  <div className={AUTH_ERROR_SLOT}>
                    {errors.phone && (
                      <p id="register-phone-error" className={AUTH_ERROR_TEXT}>
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span className="break-words">{errors.phone}</span>
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Volunteer Specific Fields */}
              {role === "volunteer" && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-md border border-slate-200 dark:border-slate-700 space-y-3">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    {t("auth.volunteer_qualifications")}
                  </p>
                  <div>
                    <label
                      htmlFor="register-skills"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                    >
                      {t("auth.volunteer_skills")}
                    </label>
                    <input
                      id="register-skills"
                      type="text"
                      disabled={loading}
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="First Aid, CPR, Search & Rescue, Swimming"
                      className={`${AUTH_INPUT_BASE} ${AUTH_INPUT_NORMAL}`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="register-vehicle"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1"
                    >
                      {t("auth.vehicle_type")}
                    </label>
                    <input
                      id="register-vehicle"
                      type="text"
                      disabled={loading}
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      placeholder="4x4 Truck, Motorcycle, None"
                      className={`${AUTH_INPUT_BASE} ${AUTH_INPUT_NORMAL}`}
                    />
                  </div>
                </div>
              )}

              {/* Password & Confirm Password Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <PasswordField
                  id="register-password"
                  inputRef={passwordRef}
                  label={t("auth.password")}
                  value={password}
                  onChange={(e) => handleFieldChange("password", e.target.value, setPassword)}
                  onBlur={() => handleBlur("password")}
                  error={errors.password}
                  liveStatus={passwordLiveStatus}
                  disabled={loading}
                  showLabel={t("auth.show_password")}
                  hideLabel={t("auth.hide_password")}
                />

                <PasswordField
                  id="register-confirm-password"
                  inputRef={confirmPasswordRef}
                  label={t("auth.confirm_password")}
                  value={confirmPassword}
                  onChange={(e) =>
                    handleFieldChange("confirm_password", e.target.value, setConfirmPassword)
                  }
                  onBlur={() => handleBlur("confirm_password")}
                  error={errors.confirm_password}
                  liveStatus={confirmLiveStatus}
                  disabled={loading}
                  showLabel={t("auth.show_confirm_password")}
                  hideLabel={t("auth.hide_confirm_password")}
                />
              </div>

              {/* Terms Checkbox (client-side only) */}
              <div>
                <div className="flex items-start space-x-2.5">
                  <input
                    ref={termsRef}
                    id="register-terms"
                    type="checkbox"
                    disabled={loading}
                    checked={agreedToTerms}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setAgreedToTerms(checked);
                      setTouched((prev) => ({ ...prev, terms: true }));
                      const msg = validateRegisterField(
                        "terms",
                        getFormState({ terms: checked }),
                        t
                      );
                      setErrors((prev) => {
                        const next = { ...prev };
                        if (msg) next.terms = msg;
                        else delete next.terms;
                        return next;
                      });
                    }}
                    aria-invalid={Boolean(errors.terms)}
                    aria-describedby={errors.terms ? "register-terms-error" : undefined}
                    className="mt-0.5 w-4 h-4 text-brand-600 border-slate-300 dark:border-slate-700 rounded focus:ring-brand-500 shrink-0"
                  />
                  <label
                    htmlFor="register-terms"
                    className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed"
                  >
                    {t("auth.terms_prefix")}{" "}
                    <Link
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 underline focus:outline-none focus:ring-2 focus:ring-brand-500 rounded"
                    >
                      {t("auth.terms_link")}
                    </Link>{" "}
                    {t("auth.terms_and")}{" "}
                    <Link
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 underline focus:outline-none focus:ring-2 focus:ring-brand-500 rounded"
                    >
                      {t("auth.privacy_link")}
                    </Link>
                  </label>
                </div>
                <div className={AUTH_ERROR_SLOT}>
                  {errors.terms && (
                    <p id="register-terms-error" className={AUTH_ERROR_TEXT}>
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="break-words">{errors.terms}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={!isFormValid || loading}
                className={AUTH_PRIMARY_BTN}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{t("auth.creating_account")}</span>
                  </>
                ) : (
                  <>
                    <span>{t("auth.register_btn")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {/* Google Quick Register */}
              <div className="pt-2">
                <div className="relative flex py-2 items-center">
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                  <span className="flex-shrink mx-4 text-xs font-medium text-slate-400 dark:text-slate-500 uppercase">
                    {t("auth.or_register_with")}
                  </span>
                  <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
                </div>

                <div className="mt-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => setShowGoogleModal(true)}
                    className={AUTH_GOOGLE_BTN}
                  >
                    <GoogleLogoIcon />
                    <span>{t("auth.google_register_btn")}</span>
                  </button>
                </div>
              </div>
            </form>

            <GoogleAuthModal
              isOpen={showGoogleModal}
              onClose={() => setShowGoogleModal(false)}
              initialEmail={email.trim()}
              initialName={fullName.trim()}
              onSubmitGoogle={loginWithGoogle}
              title="Google Registration"
              description="Enter your Gmail address to instantly register as a verified Citizen responder."
              submitLabel="Register"
            />

            {/* Link to Login */}
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 text-center">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t("auth.have_account")}{" "}
                <Link
                  href="/login"
                  className="font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 transition"
                >
                  {t("auth.sign_in_btn")}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
