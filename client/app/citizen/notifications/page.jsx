"use client";

import AppLayout from "@/components/AppLayout";
import NotificationCenter from "@/components/NotificationCenter";

export default function CitizenNotificationsPage() {
  return (
    <AppLayout allowedRoles={["citizen", "volunteer", "coordinator", "admin"]} title="Community Safety Alerts">
      <NotificationCenter roleTitle="Community Safety Notifications & Status Updates" />
    </AppLayout>
  );
}
