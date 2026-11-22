"use client";

import React from "react";
import { Shield, MapPin, Wifi, Activity } from "lucide-react";

export default function HeroIllustration() {
  return (
    <div className="relative w-full max-w-lg aspect-square rounded-[36px] bg-gradient-to-b from-[#111629] via-[#141226] to-[#0a0d18] p-7 flex flex-col justify-between shadow-2xl overflow-hidden border border-white/10 group select-none">
      {/* Background Ambient Glow & Star-like dots */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-crimson-600/15 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-60 h-60 rounded-full bg-blue-600/10 blur-3xl pointer-events-none" />

      {/* Topographic Hills & Dotted Trail Line (Inline SVG) */}
      <svg
        viewBox="0 0 400 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        {/* Subtle Background Mountain Peaks Silhouette */}
        <path
          d="M0 240L60 190L130 220L210 160L280 205L350 145L400 185V320H0V240Z"
          fill="#171e35"
          fillOpacity="0.45"
        />
        <path
          d="M0 265L90 220L170 250L250 195L330 235L400 180V320H0V265Z"
          fill="#0c1122"
          fillOpacity="0.85"
        />

        {/* Dynamic Curved Dotted Path (Nepal Crisis Network Spine) */}
        <path
          d="M 20 280 Q 140 240, 200 255 T 380 225"
          stroke="#0284c7"
          strokeWidth="3"
          strokeDasharray="6 8"
          strokeLinecap="round"
          className="opacity-75"
        />
      </svg>

      {/* Concentric Subtle Radar Rings (Center Background) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        <div className="w-56 h-56 rounded-full border border-white/[0.08]" />
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
        <div className="w-80 h-80 rounded-full border border-white/[0.04]" />
      </div>

      {/* TOP HUD: Pills */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="px-4 py-2 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur-md text-xs font-medium text-slate-200 shadow-sm">
          77 Districts Connected
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-crimson-800/60 bg-crimson-950/40 backdrop-blur-md text-xs font-semibold text-rose-300 shadow-sm">
          <span className="text-crimson-400 font-mono font-bold tracking-tighter">((o))</span>
          <span>Live Triage Active</span>
        </div>
      </div>

      {/* CENTER: Glowing Red Shield with Satellite Node Cards */}
      <div className="relative z-10 my-auto py-8">
        <div className="relative w-full h-44 flex items-center justify-center">
          {/* Floating Left Card: Koshi Basin */}
          <div className="absolute left-1 top-2 bg-[#12182b]/90 backdrop-blur-md border border-white/10 rounded-2xl p-3 flex items-center gap-3 shadow-2xl transition transform hover:scale-105">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="pr-2">
              <span className="font-bold text-white block text-xs">Koshi Basin</span>
              <span className="text-[10px] font-semibold text-amber-400">Flood Watch Active</span>
            </div>
          </div>

          {/* Central Red Glowing Squircle Button with Shield */}
          <div className="relative z-10 w-20 h-20 rounded-2xl bg-gradient-to-tr from-rose-600 via-crimson-600 to-crimson-500 shadow-[0_0_45px_rgba(220,20,60,0.65)] flex items-center justify-center text-white border-2 border-white/25 transition transform group-hover:scale-105 duration-300">
            <Shield className="w-10 h-10 text-white" strokeWidth={1.8} />
          </div>

          {/* Floating Right Card: Central Hub */}
          <div className="absolute right-1 bottom-1 bg-[#12182b]/90 backdrop-blur-md border border-white/10 rounded-2xl p-3 flex items-center gap-3 shadow-2xl transition transform hover:scale-105">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div className="pr-2">
              <span className="font-bold text-white block text-xs">Central Hub</span>
              <span className="text-[10px] font-semibold text-emerald-400">Responders Ready</span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM HUD: Mesh Status Bar */}
      <div className="relative z-10 bg-[#090d18]/85 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10 text-xs text-slate-300 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-2.5">
          <Wifi className="w-4 h-4 text-emerald-400" />
          <span className="font-serif text-[11px] sm:text-xs text-slate-200">
            Local Mesh & Offline Queue Enabled
          </span>
        </div>
        <span className="font-serif text-[11px] sm:text-xs text-slate-400">
          Nepal Grid
        </span>
      </div>
    </div>
  );
}
