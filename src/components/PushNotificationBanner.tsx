/**
 * PushNotificationBanner — prompts users to enable push notifications.
 * Shows in the header or notifications page when not yet subscribed.
 */
import { Bell, BellOff, BellRing, CheckCircle, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface PushNotificationBannerProps {
  compact?: boolean;
  className?: string;
}

export function PushNotificationBanner({ compact = false, className }: PushNotificationBannerProps) {
  const { status, subscribe, unsubscribe, sendTest } = usePushNotifications();
  const [dismissed, setDismissed] = useState(false);

  if (status === "unsupported") return null;
  if (dismissed && status !== "subscribed") return null;

  if (compact) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        {status === "loading" && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        {status === "subscribed" && (
          <Button variant="ghost" size="sm" onClick={unsubscribe} className="text-xs gap-1.5">
            <BellRing className="h-3.5 w-3.5 text-green-500" />
            <span className="hidden sm:inline">Notifications On</span>
          </Button>
        )}
        {(status === "default" || status === "denied") && (
          <Button
            variant="ghost"
            size="sm"
            onClick={subscribe}
            disabled={status === "denied"}
            className="text-xs gap-1.5"
            title={status === "denied" ? "Notifications blocked in browser settings" : "Enable push notifications"}
          >
            <Bell className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="hidden sm:inline">Enable Alerts</span>
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative rounded-lg border p-4",
        status === "subscribed"
          ? "border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950"
          : status === "denied"
          ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950"
          : "border-[#1a2744] bg-[#1a2744]/5",
        className
      )}
    >
      {/* Dismiss button */}
      {status !== "subscribed" && (
        <button
          onClick={() => setDismissed(true)}
          className="absolute top-3 right-3 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            status === "subscribed"
              ? "bg-green-100 dark:bg-green-900"
              : status === "denied"
              ? "bg-red-100 dark:bg-red-900"
              : "bg-[#1a2744]/10"
          )}
        >
          {status === "loading" && <Loader2 className="h-5 w-5 animate-spin text-[#1a2744]" />}
          {status === "subscribed" && <CheckCircle className="h-5 w-5 text-green-600" />}
          {status === "denied" && <BellOff className="h-5 w-5 text-red-600" />}
          {status === "default" && <Bell className="h-5 w-5 text-[#1a2744]" />}
        </div>

        <div className="flex-1 min-w-0">
          {status === "subscribed" && (
            <>
              <p className="font-semibold text-green-800 dark:text-green-200 text-sm">
                Push Notifications Active
              </p>
              <p className="text-xs text-green-700 dark:text-green-300 mt-0.5">
                You will receive instant alerts when visitors check in, pre-registrations are submitted, or blacklist matches are detected.
              </p>
              <div className="flex gap-2 mt-3">
                <Button size="sm" variant="outline" onClick={sendTest} className="text-xs h-7">
                  Send Test
                </Button>
                <Button size="sm" variant="ghost" onClick={unsubscribe} className="text-xs h-7 text-red-600 hover:text-red-700">
                  Disable
                </Button>
              </div>
            </>
          )}

          {status === "denied" && (
            <>
              <p className="font-semibold text-red-800 dark:text-red-200 text-sm">
                Notifications Blocked
              </p>
              <p className="text-xs text-red-700 dark:text-red-300 mt-0.5">
                Notification permission was denied. To enable push alerts, go to your browser settings and allow notifications for this site.
              </p>
            </>
          )}

          {status === "default" && (
            <>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-[#1a2744] text-sm">
                  Enable Push Notifications
                </p>
                <Badge variant="secondary" className="text-xs bg-[#d4a017]/20 text-[#d4a017] border-[#d4a017]/30">
                  Recommended
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Receive instant alerts on this device when visitors arrive, pre-registrations are submitted, or security flags are triggered — even when the app is in the background.
              </p>
              <Button
                size="sm"
                onClick={subscribe}
                className="mt-3 h-7 text-xs bg-[#1a2744] hover:bg-[#1a2744]/90 text-white"
              >
                <Bell className="h-3.5 w-3.5 mr-1.5" />
                Enable Notifications
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
