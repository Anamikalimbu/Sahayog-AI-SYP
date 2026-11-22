"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, Home, LogIn } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function ForbiddenPage() {
  const { user, isAuthenticated } = useAuth();

  const getDashboardHref = () => {
    if (!user) return "/login";
    switch (user.role) {
      case "admin":
        return "/admin";
      case "coordinator":
        return "/coordinator";
      case "volunteer":
        return "/volunteer";
      default:
        return "/citizen";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden text-center p-8 sm:p-10">
          {/* Forbidden Icon */}
          <div className="w-16 h-16 rounded-2xl bg-red-100 border border-red-200 text-red-600 flex items-center justify-center mx-auto mb-6 shadow-sm">
            <ShieldAlert className="w-8 h-8" />
          </div>

          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            403 - Access Denied
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            You do not possess the required permissions to access this crisis module. Sahayog AI enforces strict role-based access control to protect emergency intelligence.
          </p>

          {/* User Role Info */}
          {isAuthenticated && user && (
            <div className="mt-4 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600">
              <span>Signed in as: </span>
              <strong className="text-slate-900">{user.email}</strong>
              <div className="mt-1">
                <span>Role: </span>
                <span className="font-semibold text-crimson-600 uppercase tracking-wider">
                  {user.role}
                </span>
              </div>
            </div>
          )}

          {/* Action Button */}
          <div className="mt-6 space-y-3">
            <Link
              href={getDashboardHref()}
              className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm text-white bg-crimson-600 hover:bg-crimson-700 shadow-md shadow-crimson-600/20 transition flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              <span>Return to My Dashboard</span>
            </Link>

            <Link
              href="/"
              className="w-full py-2 px-4 rounded-xl font-medium text-xs text-slate-600 hover:text-slate-900 border border-slate-300 hover:bg-slate-50 transition flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Go to Public Portal</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
