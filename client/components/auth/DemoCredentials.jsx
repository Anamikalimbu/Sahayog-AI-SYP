"use client";

import React from "react";

const DEMO_ACCOUNTS = [
  {
    roleLabel: "Anamika Limbu (Admin)",
    email: "admin@sahayog.test",
    pass: "Admin123!",
  },
  {
    roleLabel: "Anamika Limbu (Coord)",
    email: "coordinator@sahayog.test",
    pass: "Coordinator123!",
  },
  {
    roleLabel: "Anamika Limbu (Vol)",
    email: "volunteer@sahayog.test",
    pass: "Volunteer123!",
  },
  {
    roleLabel: "Anamika Limbu (Citizen)",
    email: "citizen@sahayog.test",
    pass: "Citizen123!",
  },
];

export default function DemoCredentials({ onFill }) {
  return (
    <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 text-xs">
      <p className="font-bold text-slate-300 uppercase tracking-wider text-[11px] mb-2">
        Demo Credentials — Anamika Limbu (Click to fill):
      </p>
      <div className="grid grid-cols-2 gap-2">
        {DEMO_ACCOUNTS.map((acct) => (
          <button
            key={acct.email}
            type="button"
            onClick={() => onFill?.(acct.email, acct.pass)}
            className="p-2 bg-slate-700/60 hover:bg-slate-700 text-left rounded-lg transition focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <span className="font-semibold text-white block truncate">
              {acct.roleLabel}
            </span>
            <span className="text-[10px] text-slate-300 block truncate">
              {acct.email}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
