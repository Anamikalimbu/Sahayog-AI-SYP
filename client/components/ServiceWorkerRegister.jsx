"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          console.log("Sahayog AI ServiceWorker registered:", reg.scope);
        })
        .catch((err) => {
          console.warn("ServiceWorker registration skipped or failed:", err);
        });
    }
  }, []);

  return null;
}
