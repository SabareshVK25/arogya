import { CheckCheck, Trash2 } from "lucide-react";

import { EmptyState } from "../components/common/EmptyState";
import { LoadingState } from "../components/common/LoadingState";
import { PageHeader } from "../components/common/PageHeader";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { useResource } from "../hooks/useResource";
import { api } from "../lib/api";
import { formatDateTime } from "../lib/utils";
import type { NotificationItem } from "../types";

export function NotificationsPage() {
  const notifications = useResource<NotificationItem[]>("/notifications");

  const markAllRead = async () => {
    await api.post("/notifications/mark-all-read", {});
    await notifications.reload();
  };

  const remove = async (id: number) => {
    await api.delete(`/notifications/${id}`);
    await notifications.reload();
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Care alerts, appointment messages, and platform updates."
        action={
          <Button variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
        }
      />
      {notifications.loading ? <LoadingState label="Loading notifications" /> : null}
      <div className="space-y-3">
        {notifications.data?.length ? (
          notifications.data.map((notification) => (
            <Card key={notification.id}>
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{notification.title}</p>
                    <Badge tone={notification.is_read ? "neutral" : "default"}>
                      {notification.is_read ? "Read" : "New"}
                    </Badge>
                    <Badge tone="neutral">{notification.category}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{notification.message}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{formatDateTime(notification.created_at)}</p>
                </div>
                <Button variant="ghost" size="icon" onClick={() => remove(notification.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        ) : (
          <EmptyState title="No notifications" text="You are caught up." />
        )}
      </div>
    </div>
  );
}
