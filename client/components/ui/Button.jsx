"use client";

import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";

export const Button = forwardRef(function Button(
  {
    children,
    variant = "brand",
    size = "md",
    loading = false,
    disabled = false,
    className = "",
    type = "button",
    touchFriendly = true,
    ...props
  },
  ref
) {
  const baseClasses =
    "inline-flex items-center justify-center font-semibold rounded-xl transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none select-none";

  const variants = {
    brand:
      "bg-brand-600 hover:bg-brand-700 text-white shadow-sm active:bg-brand-800 dark:bg-brand-600 dark:hover:bg-brand-500",
    secondary:
      "bg-slate-100 hover:bg-slate-200 text-slate-800 active:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100",
    destructive:
      "bg-red-600 hover:bg-red-700 text-white shadow-sm active:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500",
    danger:
      "bg-red-600 hover:bg-red-700 text-white shadow-sm active:bg-red-800 dark:bg-red-600 dark:hover:bg-red-500",
    outline:
      "border border-slate-300 hover:bg-slate-50 text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800",
    ghost:
      "text-slate-700 hover:bg-slate-100 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2.5 text-xs sm:text-sm",
    lg: "px-5 py-3 text-sm sm:text-base",
  };

  const touchClass = touchFriendly ? "min-h-[44px]" : "";

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`${baseClasses} ${variants[variant] || variants.brand} ${
        sizes[size] || sizes.md
      } ${touchClass} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          <span>{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
});

export default Button;
