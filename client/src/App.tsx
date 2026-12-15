import { useEffect } from "react";
import { Wallet } from "lucide-react";

import { AuthPage } from "@/components/auth/AuthPage";
import { Overview } from "@/components/dashboard/Overview";
import { EventDetail } from "@/components/events/EventDetail";
import { EventsManager } from "@/components/events/EventsManager";
import { DailyExpenses } from "@/components/expenses/DailyExpenses";
import { AppShell } from "@/components/layout/AppShell";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/store/useAuthStore";
import { useExpenseStore } from "@/store/useExpenseStore";
import type { ActiveTab } from "@/types";

function LoadingScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 text-muted-foreground">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Wallet className="size-6" />
      </span>
      <p className="text-sm">Loading your workspace…</p>
    </div>
  );
}

export default function App() {
  const authStatus = useAuthStore((state) => state.status);
  const checkAuth = useAuthStore((state) => state.check);
  const bootstrap = useExpenseStore((state) => state.bootstrap);
  const activeTab = useExpenseStore((state) => state.activeTab);
  const selectedEventId = useExpenseStore((state) => state.selectedEventId);
  const setActiveTab = useExpenseStore((state) => state.setActiveTab);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authStatus === "authenticated") void bootstrap();
  }, [authStatus, bootstrap]);

  if (authStatus === "idle" || authStatus === "loading") return <LoadingScreen />;
  if (authStatus === "unauthenticated") return <AuthPage />;

  return (
    <AppShell>
      <Tabs
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as ActiveTab)}
      >
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="daily">Daily Expenses</TabsTrigger>
          <TabsTrigger value="events">Events Manager</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-5">
          <Overview />
        </TabsContent>
        <TabsContent value="daily" className="mt-5">
          <DailyExpenses />
        </TabsContent>
        <TabsContent value="events" className="mt-5">
          {selectedEventId ? <EventDetail /> : <EventsManager />}
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
