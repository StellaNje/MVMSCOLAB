
import { trpc } from "@/lib/trpc";
import { formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, BellOff, Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { PushNotificationBanner } from "@/components/PushNotificationBanner";

export default function Notifications() {
  const utils = trpc.useUtils();
  const { data: notifications = [] } = trpc.notifications.list.useQuery();

  const markReadMutation = trpc.notifications.markRead.useMutation({
    onSuccess: () => { utils.notifications.list.invalidate(); utils.notifications.unreadCount.invalidate(); },
  });
  const markAllReadMutation = trpc.notifications.markAllRead.useMutation({
    onSuccess: () => { toast.success("All notifications marked as read."); utils.notifications.list.invalidate(); utils.notifications.unreadCount.invalidate(); },
  });

  const unread = notifications.filter((n: any) => !n.read).length;

  const typeIcon: Record<string, string> = {
    visitor_arrived: "🚶",
    pre_registration: "📋",
    check_in: "✅",
    check_out: "🚪",
    alert: "⚠️",
    system: "🔔",
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><Bell size={22} className="text-primary" />Notifications</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{unread} unread notification{unread !== 1 ? "s" : ""}</p>
          </div>
          {unread > 0 && (
            <Button variant="outline" size="sm" onClick={() => markAllReadMutation.mutate()} className="flex items-center gap-2">
              <CheckCheck size={14} />Mark All as Read
            </Button>
          )}
        </div>

        {/* Push notification opt-in banner */}
        <PushNotificationBanner />

        <Card className="border-border shadow-sm">
          <CardContent className="p-0">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <BellOff size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((n: any) => (
                  <div key={n.id} className={cn("flex items-start gap-4 px-4 py-4 transition-colors", !n.read && "bg-primary/5")}>
                    <div className="text-2xl flex-shrink-0 mt-0.5">{typeIcon[n.type] ?? "🔔"}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className={cn("text-sm", !n.read ? "font-semibold" : "font-medium")}>{n.title}</p>
                          <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">{formatDateTime(n.createdAt)}</p>
                        </div>
                        {!n.read && (
                          <Button size="sm" variant="ghost" className="h-7 text-xs shrink-0" onClick={() => markReadMutation.mutate({ id: n.id })}>
                            <Check size={12} className="mr-1" />Mark Read
                          </Button>
                        )}
                      </div>
                    </div>
                    {!n.read && <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
