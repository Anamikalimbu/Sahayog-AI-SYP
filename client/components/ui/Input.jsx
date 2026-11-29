"use client";

import React, { forwardRef } from "react";
import { AlertCircle } from "lucide-react";

export const Input = forwardRef(function Input(
  {
    label,
    error,
    helperText,
    required = false,
    className = "",
    id,
    type = "text",
    ...props
  },
  ref
) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          type={type}
          aria-invalid={error ? "true" : "false"}
          className={`w-full px-3.5 py-2.5 min-h-[44px] text-xs sm:text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border rounded-xl shadow-sm transition placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 disabled:opacity-50 disabled:bg-slate-50 dark:disabled:bg-slate-900 ${
            error
              ? "border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500"
              : "border-slate-300 dark:border-slate-700 hover:border-slate-400"
          } ${className}`}
          {...props}
        />
      </div>

      {error ? (
        <p className="text-[11px] sm:text-xs text-red-600 dark:text-red-400 flex items-center space-x-1 mt-1 font-medium">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

export default Input;
