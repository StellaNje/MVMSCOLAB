/**
 * usePushNotifications — manages Web Push subscription lifecycle.
 * Requests permission, subscribes via VAPID, and syncs with the backend.
 */
import { useState, useEffect, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export type PushStatus = "unsupported" | "denied" | "default" | "subscribed" | "loading";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotifications() {
  const [status, setStatus] = useState<PushStatus>("loading");
  const [subscription, setSubscription] = useState<PushSubscriptionJSON | null>(null);

  const { data: vapidData } = trpc.push.vapidPublicKey.useQuery();
  const subscribeMutation = trpc.push.subscribe.useMutation();
  const unsubscribeMutation = trpc.push.unsubscribe.useMutation();
  const testMutation = trpc.push.test.useMutation();

  // Check initial status
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setStatus("unsupported");
      return;
    }
    const perm = Notification.permission;
    if (perm === "denied") {
      setStatus("denied");
      return;
    }
    // Check if already subscribed
    navigator.serviceWorker.ready.then(reg => {
      reg.pushManager.getSubscription().then(sub => {
        if (sub) {
          setSubscription(sub.toJSON());
          setStatus("subscribed");
        } else {
          setStatus(perm === "granted" ? "default" : "default");
        }
      });
    });
  }, []);

  const subscribe = useCallback(async () => {
    if (!vapidData?.key) {
      toast.error("Push configuration not available. Contact system administrator.");
      return;
    }
    try {
      setStatus("loading");
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatus("denied");
        toast.error("Notification permission denied. Please enable notifications in your browser settings.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidData.key),
      });
      const subJson = sub.toJSON();
      const keys = subJson.keys as { p256dh: string; auth: string };
      await subscribeMutation.mutateAsync({
        endpoint: subJson.endpoint!,
        p256dh: keys.p256dh,
        auth: keys.auth,
        userAgent: navigator.userAgent.substring(0, 200),
      });
      setSubscription(subJson);
      setStatus("subscribed");
      toast.success("Push notifications enabled! You will be alerted when visitors arrive.");
    } catch (err) {
      console.error("[Push] Subscribe error:", err);
      setStatus("default");
      toast.error("Failed to enable push notifications. Please try again.");
    }
  }, [vapidData, subscribeMutation]);

  const unsubscribe = useCallback(async () => {
    try {
      setStatus("loading");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await unsubscribeMutation.mutateAsync({ endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setSubscription(null);
      setStatus("default");
      toast.success("Push notifications disabled.");
    } catch (err) {
      console.error("[Push] Unsubscribe error:", err);
      toast.error("Failed to disable push notifications.");
      setStatus("subscribed");
    }
  }, [unsubscribeMutation]);

  const sendTest = useCallback(async () => {
    try {
      await testMutation.mutateAsync();
      toast.success("Test notification sent! Check your device.");
    } catch {
      toast.error("Failed to send test notification.");
    }
  }, [testMutation]);

  return { status, subscription, subscribe, unsubscribe, sendTest };
}
