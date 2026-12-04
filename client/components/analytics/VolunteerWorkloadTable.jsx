"use client";

import React, { useState, useMemo } from "react";
import { ArrowUpDown, ArrowUp, ArrowDown, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function VolunteerWorkloadTable({ rows = [] }) {
  const { t } = useI18n();
  const [sortBy, setSortBy] = useState("open_tasks");
  const [sortDir, setSortDir] = useState("desc");

  const handleSort = (col) => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir(col === "name" ? "asc" : "desc");
    }
  };

  const sortedRows = useMemo(() => {
    const copy = [...(Array.isArray(rows) ? rows : [])];
    copy.sort((a, b) => {
      if (sortBy === "name") {
        const cmp = String(a.name || "").localeCompare(String(b.name || ""));
        return sortDir === "asc" ? cmp : -cmp;
      }
      const va = Number(a[sortBy] ?? 0);
      const vb = Number(b[sortBy] ?? 0);
      return sortDir === "asc" ? va - vb : vb - va;
    });
    return copy;
  }, [rows, sortBy, sortDir]);

  const SortIcon = ({ col }) => {
    if (sortBy !== col) return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />;
    return sortDir === "asc" ? (
      <ArrowUp className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
    );
  };

  const getAriaSort = (col) => {
    if (sortBy !== col) return "none";
    return sortDir === "asc" ? "ascending" : "descending";
  };

  return (
    <section
      aria-label={t("analytics.table_title")}
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/70 dark:border-brand-800">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
              {t("analytics.table_title")}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t("analytics.table_subtitle")}
            </p>
          </div>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {t("analytics.sort_hint")}
        </span>
      </div>

      {sortedRows.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200/70 dark:border-slate-800">
          {t("analytics.no_volunteer_tasks")}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <th scope="col" aria-sort={getAriaSort("name")} className="py-2.5 pr-4">
                  <button
                    type="button"
                    onClick={() => handleSort("name")}
                    className="inline-flex items-center gap-1.5 font-extrabold hover:text-brand-600 dark:hover:text-brand-400 transition"
                  >
                    <span>{t("analytics.col_volunteer")}</span>
                    <SortIcon col="name" />
                  </button>
                </th>
                <th scope="col" aria-sort={getAriaSort("open_tasks")} className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort("open_tasks")}
                    className="inline-flex items-center gap-1.5 font-extrabold hover:text-brand-600 dark:hover:text-brand-400 transition"
                  >
                    <span>{t("analytics.col_open_tasks")}</span>
                    <SortIcon col="open_tasks" />
                  </button>
                </th>
                <th scope="col" aria-sort={getAriaSort("completed_tasks")} className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort("completed_tasks")}
                    className="inline-flex items-center gap-1.5 font-extrabold hover:text-brand-600 dark:hover:text-brand-400 transition"
                  >
                    <span>{t("analytics.col_completed_tasks")}</span>
                    <SortIcon col="completed_tasks" />
                  </button>
                </th>
                <th scope="col" aria-sort={getAriaSort("total_tasks")} className="py-2.5 pl-4">
                  <button
                    type="button"
                    onClick={() => handleSort("total_tasks")}
                    className="inline-flex items-center gap-1.5 font-extrabold hover:text-brand-600 dark:hover:text-brand-400 transition"
                  >
                    <span>{t("analytics.col_total_tasks")}</span>
                    <SortIcon col="total_tasks" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row) => (
                <tr
                  key={row.volunteer_id}
                  className="border-b border-slate-100 dark:border-slate-800/70 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition"
                >
                  <td className="py-3 pr-4 font-bold text-slate-900 dark:text-slate-100">
                    {row.name}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300">
                      {row.open_tasks}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300">
                      {row.completed_tasks}
                    </span>
                  </td>
                  <td className="py-3 pl-4 font-bold text-slate-700 dark:text-slate-300">
                    {row.total_tasks}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
