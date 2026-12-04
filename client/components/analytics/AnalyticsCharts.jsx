"use client";

import React, { useState } from "react";
import { useI18n } from "@/lib/i18n";

/**
 * Fixed categorical chart palette order:
 * 0: brand-600, 1: emerald-500, 2: amber-500, 3: sky-500, 4: slate-500
 */
const CATEGORY_STYLES = [
  {
    bar: "bg-brand-600 dark:bg-brand-500",
    dot: "bg-brand-600 dark:bg-brand-500",
    svgFill: "fill-brand-600 dark:fill-brand-500",
    text: "text-brand-700 dark:text-brand-300",
  },
  {
    bar: "bg-emerald-500",
    dot: "bg-emerald-500",
    svgFill: "fill-emerald-500",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  {
    bar: "bg-amber-500",
    dot: "bg-amber-500",
    svgFill: "fill-amber-500",
    text: "text-amber-700 dark:text-amber-300",
  },
  {
    bar: "bg-sky-500",
    dot: "bg-sky-500",
    svgFill: "fill-sky-500",
    text: "text-sky-700 dark:text-sky-300",
  },
  {
    bar: "bg-slate-500",
    dot: "bg-slate-500",
    svgFill: "fill-slate-500",
    text: "text-slate-700 dark:text-slate-300",
  },
];

const SEVERITY_STYLES = {
  critical: {
    bar: "bg-crisis-critical",
    dot: "bg-crisis-critical",
  },
  high: {
    bar: "bg-crisis-high",
    dot: "bg-crisis-high",
  },
  medium: {
    bar: "bg-crisis-medium",
    dot: "bg-crisis-medium",
  },
  low: {
    bar: "bg-crisis-low",
    dot: "bg-crisis-low",
  },
};

function AccessibleDataTable({ summaryLabel, columns, rows }) {
  return (
    <details className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
      <summary className="cursor-pointer font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 select-none">
        {summaryLabel}
      </summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              {columns.map((col) => (
                <th key={col} className="py-1.5 pr-4 font-bold">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={idx}
                className="border-b border-slate-100 dark:border-slate-800/70 text-slate-700 dark:text-slate-300"
              >
                <td className="py-1.5 pr-4 font-medium">{row.label}</td>
                <td className="py-1.5 font-bold">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/**
 * Responsive line chart with hover/focus tooltip and horizontal scroll on narrow mobile viewports.
 */
export function ReportsTrendChart({ title, data = [], xLabel, yLabel }) {
  const { t } = useI18n();
  const [activeIdx, setActiveIdx] = useState(null);

  const safeData = Array.isArray(data) ? data : [];
  const maxVal = Math.max(1, ...safeData.map((d) => d.count || 0));
  const totalInSeries = safeData.reduce((acc, d) => acc + (d.count || 0), 0);

  const width = Math.max(520, safeData.length * 16);
  const height = 220;
  const padLeft = 38;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx) => {
    if (safeData.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (safeData.length - 1)) * plotW;
  };
  const getY = (val) => padTop + plotH - (val / maxVal) * plotH;

  const pointsAttr = safeData.map((d, idx) => `${getX(idx)},${getY(d.count || 0)}`).join(" ");
  const yTicks = [0, Math.ceil(maxVal / 2), maxVal];
  const labelStride = Math.max(1, Math.ceil(safeData.length / 7));

  const activePoint = activeIdx !== null ? safeData[activeIdx] : null;

  return (
    <section
      aria-label={title}
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {xLabel} • {yLabel} ({totalInSeries})
          </p>
        </div>

        <div
          aria-live="polite"
          className="min-h-[24px] px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200"
        >
          {activePoint ? `${activePoint.date}: ${activePoint.count}` : `${safeData.length}d`}
        </div>
      </div>

      {safeData.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
          {t("analytics.empty_title")}
        </div>
      ) : (
        <div className="overflow-x-auto pb-1">
          <svg
            role="img"
            aria-label={`${title}: ${totalInSeries} ${yLabel}`}
            viewBox={`0 0 ${width} ${height}`}
            className="w-full min-w-[460px] h-56 select-none"
          >
            {/* Horizontal grid lines & Y ticks */}
            {yTicks.map((tickVal, i) => {
              const y = getY(tickVal);
              return (
                <g key={`${tickVal}-${i}`}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-slate-800"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-semibold"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {/* Axis lines */}
            <line
              x1={padLeft}
              y1={padTop}
              x2={padLeft}
              y2={height - padBottom}
              className="stroke-slate-300 dark:stroke-slate-700"
            />
            <line
              x1={padLeft}
              y1={height - padBottom}
              x2={width - padRight}
              y2={height - padBottom}
              className="stroke-slate-300 dark:stroke-slate-700"
            />

            {/* Trend line */}
            {safeData.length > 1 && (
              <polyline
                fill="none"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsAttr}
                className="stroke-brand-600 dark:stroke-brand-500"
              />
            )}

            {/* Data points + X ticks */}
            {safeData.map((d, idx) => {
              const cx = getX(idx);
              const cy = getY(d.count || 0);
              const showLabel = idx % labelStride === 0 || idx === safeData.length - 1;
              const isActive = activeIdx === idx;
              return (
                <g key={d.date}>
                  {showLabel && (
                    <text
                      x={cx}
                      y={height - 12}
                      textAnchor="middle"
                      className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                    >
                      {d.date.slice(5)}
                    </text>
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isActive ? 5.5 : 3.5}
                    tabIndex={0}
                    aria-label={`${d.date}: ${d.count}`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseLeave={() => setActiveIdx(null)}
                    onFocus={() => setActiveIdx(idx)}
                    onBlur={() => setActiveIdx(null)}
                    className="fill-brand-600 dark:fill-brand-400 stroke-white dark:stroke-slate-900 cursor-pointer outline-none"
                    strokeWidth="1.5"
                  >
                    <title>{`${d.date}: ${d.count}`}</title>
                  </circle>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <AccessibleDataTable
        summaryLabel={t("analytics.data_table_fallback")}
        columns={[xLabel, yLabel]}
        rows={safeData.map((d) => ({ label: d.date, value: d.count }))}
      />
    </section>
  );
}

/**
 * Horizontal bar chart with fixed category palette or crisis.* severity palette.
 */
export function CategoryBarChart({
  title,
  items = [],
  axisLabel,
  countLabel,
  useSeverityPalette = false,
}) {
  const { t } = useI18n();
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const safeItems = Array.isArray(items) ? items : [];
  const maxVal = Math.max(1, ...safeItems.map((i) => i.count || 0));
  const totalCount = safeItems.reduce((acc, i) => acc + (i.count || 0), 0);

  return (
    <section
      aria-label={title}
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {axisLabel} • {countLabel} ({totalCount})
            </p>
          </div>
          {hoveredIdx !== null && safeItems[hoveredIdx] && (
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              {safeItems[hoveredIdx].label}: {safeItems[hoveredIdx].count}
            </span>
          )}
        </div>

        {safeItems.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">
            {t("analytics.empty_title")}
          </div>
        ) : (
          <div className="space-y-3" role="list" aria-label={title}>
            {safeItems.map((item, idx) => {
              const pct = Math.round(((item.count || 0) / maxVal) * 100);
              const sharePct = totalCount > 0 ? Math.round(((item.count || 0) / totalCount) * 100) : 0;
              const style = useSeverityPalette
                ? SEVERITY_STYLES[item.key] || CATEGORY_STYLES[idx % CATEGORY_STYLES.length]
                : CATEGORY_STYLES[idx % CATEGORY_STYLES.length];
              return (
                <div
                  key={item.key || item.label}
                  role="listitem"
                  tabIndex={0}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  title={`${item.label}: ${item.count} (${sharePct}%)`}
                  className="space-y-1 outline-none focus:ring-2 focus:ring-brand-500 rounded-lg p-1 -m-1"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 truncate flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${style.dot}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-slate-100 shrink-0">
                      {item.count}{" "}
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        ({sharePct}%)
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                      style={{ width: `${Math.max(item.count > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AccessibleDataTable
        summaryLabel={t("analytics.data_table_fallback")}
        columns={[axisLabel, countLabel]}
        rows={safeItems.map((item) => ({ label: item.label, value: item.count }))}
      />
    </section>
  );
}

/**
 * Stacked horizontal status bar chart with legend and tooltips.
 */
export function StatusStackedChart({ title, items = [], axisLabel, countLabel }) {
  const { t } = useI18n();
  const [hoveredKey, setHoveredKey] = useState(null);

  const safeItems = Array.isArray(items) ? items : [];
  const totalCount = safeItems.reduce((acc, i) => acc + (i.count || 0), 0);

  return (
    <section
      aria-label={title}
      className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {axisLabel} • {countLabel} ({totalCount})
            </p>
          </div>
          {hoveredKey && (
            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              {hoveredKey}
            </span>
          )}
        </div>

        {totalCount === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 dark:text-slate-500">
            {t("analytics.empty_title")}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Stacked Bar */}
            <div
              role="img"
              aria-label={`${title}: ${safeItems.map((i) => `${i.label} ${i.count}`).join(", ")}`}
              className="w-full h-7 rounded-xl overflow-hidden flex bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              {safeItems
                .filter((i) => i.count > 0)
                .map((item, idx) => {
                  const pct = (item.count / totalCount) * 100;
                  const style = CATEGORY_STYLES[idx % CATEGORY_STYLES.length];
                  return (
                    <div
                      key={item.key}
                      tabIndex={0}
                      onMouseEnter={() => setHoveredKey(`${item.label}: ${item.count}`)}
                      onMouseLeave={() => setHoveredKey(null)}
                      onFocus={() => setHoveredKey(`${item.label}: ${item.count}`)}
                      onBlur={() => setHoveredKey(null)}
                      title={`${item.label}: ${item.count} (${Math.round(pct)}%)`}
                      style={{ width: `${pct}%` }}
                      className={`h-full transition-opacity hover:opacity-85 outline-none ${style.bar}`}
                    />
                  );
                })}
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {safeItems.map((item, idx) => {
                const style = CATEGORY_STYLES[idx % CATEGORY_STYLES.length];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800"
                  >
                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold truncate">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${style.dot}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-slate-100">
                      {item.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <AccessibleDataTable
        summaryLabel={t("analytics.data_table_fallback")}
        columns={[axisLabel, countLabel]}
        rows={safeItems.map((item) => ({ label: item.label, value: item.count }))}
      />
    </section>
  );
}
