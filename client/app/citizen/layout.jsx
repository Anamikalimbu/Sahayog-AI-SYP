"use client";

import React from "react";

/**
 * Citizen route wrapper.
 * Global offline, queued-report sync, install, and SW update banners are handled
 * app-wide inside RootLayout via PwaManager so banners never duplicate here.
 */
export default function CitizenLayout({ children }) {
  return <div className="relative min-h-screen">{children}</div>;
}
