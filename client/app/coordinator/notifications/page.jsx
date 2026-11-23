"use client";

import AppLayout from "@/components/AppLayout";
import NotificationCenter from "@/components/NotificationCenter";

export default function CoordinatorNotificationsPage() {
  return (
    <AppLayout allowedRoles={["coordinator", "admin"]} title="Coordinator Notifications">
      <NotificationCenter roleTitle="Coordinator Alerts & Dispatches" />
    </AppLayout>
  );
}
