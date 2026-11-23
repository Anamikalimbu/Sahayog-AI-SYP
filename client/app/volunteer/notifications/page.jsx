"use client";

import AppLayout from "@/components/AppLayout";
import NotificationCenter from "@/components/NotificationCenter";

export default function VolunteerNotificationsPage() {
  return (
    <AppLayout allowedRoles={["volunteer", "coordinator", "admin"]} title="Volunteer Directives & Alerts">
      <NotificationCenter roleTitle="Volunteer Mission Alerts & Directives" />
    </AppLayout>
  );
}
