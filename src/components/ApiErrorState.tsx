// ─── API Error State + Retry Component ────────────────────────────────────────
import { motion } from "framer-motion";
import { AlertTriangle, RefreshCw, WifiOff, ShieldX, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ApiErrorStateProps {
    error: Error | { message: string } | null;
    onRetry?: () => void;
    isRetrying?: boolean;
    title?: string;
    className?: string;
    compact?: boolean;
}

function getErrorInfo(error: Error | { message: string } | null) {
    const msg = error?.message ?? "An unexpected error occurred.";
    const lower = msg.toLowerCase();

    if (lower.includes("network") || lower.includes("fetch") || lower.includes("failed to fetch")) {
        return {
            icon: WifiOff,
            title: "Network Error",
            description: "Unable to reach the server. Check your connection and try again.",
            color: "text-amber-500",
            bgColor: "bg-amber-50 dark:bg-amber-950/20",
            borderColor: "border-amber-200 dark:border-amber-800",
        };
    }
    if (lower.includes("unauthorized") || lower.includes("authentication")) {
        return {
            icon: ShieldX,
            title: "Authentication Error",
            description: "Your session may have expired. Please sign in again.",
            color: "text-red-500",
            bgColor: "bg-red-50 dark:bg-red-950/20",
            borderColor: "border-red-200 dark:border-red-800",
        };
    }
    if (lower.includes("forbidden") || lower.includes("clearance")) {
        return {
            icon: ShieldX,
            title: "Access Denied",
            description: "You do not have sufficient clearance for this operation.",
            color: "text-red-500",
            bgColor: "bg-red-50 dark:bg-red-950/20",
            borderColor: "border-red-200 dark:border-red-800",
        };
    }
    if (lower.includes("server") || lower.includes("500") || lower.includes("internal")) {
        return {
            icon: ServerCrash,
            title: "Server Error",
            description: "The server encountered an error. Our team has been notified.",
            color: "text-orange-500",
            bgColor: "bg-orange-50 dark:bg-orange-950/20",
            borderColor: "border-orange-200 dark:border-orange-800",
        };
    }

    return {
        icon: AlertTriangle,
        title: "Error",
        description: msg,
        color: "text-destructive",
        bgColor: "bg-destructive/5",
        borderColor: "border-destructive/20",
    };
}

export default function ApiErrorState({ error, onRetry, isRetrying, title, className, compact }: ApiErrorStateProps) {
    const info = getErrorInfo(error);
    const Icon = info.icon;

    if (compact) {
        return (
            <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2",
                    info.bgColor, info.borderColor,
                    className
                )}
            >
                <Icon size={16} className={info.color} />
                <span className="text-sm text-foreground flex-1">{title ?? info.description}</span>
                {onRetry && (
                    <Button variant="ghost" size="sm" onClick={onRetry} disabled={isRetrying} className="h-7 px-2">
                        <RefreshCw size={14} className={cn("mr-1", isRetrying && "animate-spin")} />
                        Retry
                    </Button>
                )}
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className={cn(
                "flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed p-8 text-center",
                info.bgColor, info.borderColor,
                className
            )}
        >
            <motion.div
                initial={{ rotate: -12 }}
                animate={{ rotate: 0 }}
                transition={{ type: "spring", stiffness: 200 }}
            >
                <Icon size={40} className={info.color} />
            </motion.div>
            <div className="space-y-1">
                <h3 className="text-lg font-semibold text-foreground">{title ?? info.title}</h3>
                <p className="text-sm text-muted-foreground max-w-md">{info.description}</p>
            </div>
            {onRetry && (
                <Button variant="outline" onClick={onRetry} disabled={isRetrying} className="mt-2">
                    <RefreshCw size={16} className={cn("mr-2", isRetrying && "animate-spin")} />
                    {isRetrying ? "Retrying..." : "Try Again"}
                </Button>
            )}
        </motion.div>
    );
}

/** Inline error message for forms */
export function FormError({ message }: { message?: string | null }) {
    if (!message) return null;
    return (
        <motion.div
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            className="bg-destructive/10 border border-destructive/30 rounded-lg px-3 py-2"
        >
            <p className="text-sm text-destructive font-medium">{message}</p>
        </motion.div>
    );
}
