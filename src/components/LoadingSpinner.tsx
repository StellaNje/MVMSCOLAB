// ─── Loading Spinner Components ───────────────────────────────────────────────
import { motion } from "framer-motion";
import { Loader2, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpinnerProps {
    size?: "sm" | "md" | "lg";
    message?: string;
    className?: string;
}

const sizeMap = {
    sm: { icon: 16, text: "text-xs" },
    md: { icon: 24, text: "text-sm" },
    lg: { icon: 36, text: "text-base" },
};

/** Inline spinner for buttons and small areas */
export function InlineSpinner({ size = "sm", message, className }: SpinnerProps) {
    const s = sizeMap[size];
    return (
        <span className={cn("inline-flex items-center gap-1.5", className)}>
            <Loader2 size={s.icon} className="animate-spin text-primary" />
            {message && <span className={cn("text-muted-foreground", s.text)}>{message}</span>}
        </span>
    );
}

/** Full-page loading overlay */
export function PageLoader({ message = "Loading..." }: { message?: string }) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm"
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col items-center gap-4"
            >
                <div className="relative">
                    <Shield size={48} className="text-primary" />
                    <motion.div
                        className="absolute inset-0 flex items-center justify-center"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    >
                        <Loader2 size={64} className="text-primary/30" />
                    </motion.div>
                </div>
                <p className="text-sm font-medium text-muted-foreground animate-pulse">{message}</p>
            </motion.div>
        </motion.div>
    );
}

/** Card/section loading skeleton */
export function CardSkeleton({ rows = 3 }: { rows?: number }) {
    return (
        <div className="space-y-3 p-4">
            {Array.from({ length: rows }).map((_, i) => (
                <motion.div
                    key={i}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="flex gap-3"
                >
                    <div className="h-4 w-4 rounded bg-muted animate-pulse" />
                    <div className="flex-1 space-y-2">
                        <div className="h-3 rounded bg-muted animate-pulse" style={{ width: `${70 + Math.random() * 30}%` }} />
                        <div className="h-2 rounded bg-muted/60 animate-pulse" style={{ width: `${40 + Math.random() * 40}%` }} />
                    </div>
                </motion.div>
            ))}
        </div>
    );
}

/** Table loading skeleton */
export function TableSkeleton({ cols = 5, rows = 5 }: { cols?: number; rows?: number }) {
    return (
        <div className="overflow-hidden rounded-lg border border-border">
            {/* Header */}
            <div className="flex gap-px bg-muted/40 p-3">
                {Array.from({ length: cols }).map((_, i) => (
                    <div key={i} className="h-3 flex-1 rounded bg-muted animate-pulse mx-2" />
                ))}
            </div>
            {/* Rows */}
            {Array.from({ length: rows }).map((_, r) => (
                <div key={r} className="flex gap-px border-t border-border p-3">
                    {Array.from({ length: cols }).map((_, c) => (
                        <motion.div
                            key={c}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: (r * cols + c) * 0.02 }}
                            className="h-3 flex-1 rounded bg-muted/50 animate-pulse mx-2"
                            style={{ width: `${50 + Math.random() * 50}%` }}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}
