"use client";

import React from "react";
import AppLayout from "@/components/AppLayout";
import NotificationCenter from "@/components/NotificationCenter";

export default function AdminNotificationsPage() {
  return (
    <AppLayout
      allowedRoles={["admin"]}
      title="Administrator Directives & Security Notifications"
    >
      <NotificationCenter roleTitle="Administrator Directives & Security Notifications" />
    </AppLayout>
  );
}
