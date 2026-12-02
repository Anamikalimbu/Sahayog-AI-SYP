"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function RouteGuard({ children, allowedRoles = [] }) {
  const { user, loading, hasRole } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [user, loading, pathname, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Verifying access credentials...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Check role authorization
  if (allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 p-8 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 text-center">
          <div className="w-14 h-14 bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">403 — Unauthorized Access</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
            Your account role (<span className="font-semibold text-slate-800 dark:text-slate-100">{user.role}</span>) does not have authorization to view this area.
          </p>
          <div className="flex justify-center">
            <Link
              href={
                user.role === "admin"
                  ? "/admin"
                  : user.role === "coordinator"
                  ? "/coordinator"
                  : user.role === "volunteer"
                  ? "/volunteer"
                  : "/citizen"
              }
              className="inline-flex items-center space-x-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 dark:hover:bg-brand-500 text-white rounded-lg text-sm font-medium transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to My Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
