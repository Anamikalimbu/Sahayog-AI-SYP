"use client";

import React, { useState } from "react";
import { AlertCircle, Check, Eye, EyeOff } from "lucide-react";
import {
  AUTH_ERROR_SLOT,
  AUTH_ERROR_TEXT,
  AUTH_INPUT_BASE,
  AUTH_INPUT_ERROR,
  AUTH_INPUT_NORMAL,
  AUTH_LABEL_CLASS,
} from "@/components/auth/authStyles";

export default function PasswordField({
  id,
  label,
  labelRight = null,
  value,
  onChange,
  onBlur,
  error = "",
  liveStatus = null,
  autoComplete = "new-password",
  placeholder = "••••••••",
  disabled = false,
  inputRef = null,
  showLabel = "Show password",
  hideLabel = "Hide password",
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const liveId = `${id}-live`;

  const describedBy = error
    ? errorId
    : liveStatus?.text
    ? liveId
    : undefined;

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label htmlFor={id} className={`${AUTH_LABEL_CLASS} mb-0`}>
          {label}
        </label>
        {labelRight}
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          placeholder={placeholder}
          className={`${AUTH_INPUT_BASE} pr-11 ${
            error ? AUTH_INPUT_ERROR : AUTH_INPUT_NORMAL
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 rounded-xl disabled:opacity-50"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      <div className={AUTH_ERROR_SLOT}>
        {error ? (
          <p id={errorId} className={AUTH_ERROR_TEXT}>
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="break-words">{error}</span>
          </p>
        ) : liveStatus?.text ? (
          <p
            id={liveId}
            aria-live="polite"
            className={`text-xs flex items-center space-x-1 leading-snug ${
              liveStatus.matched
                ? "text-emerald-600 dark:text-emerald-400"
                : liveStatus.tone === "warning"
                ? "text-amber-600 dark:text-amber-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {liveStatus.matched ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="break-words">{liveStatus.text}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
