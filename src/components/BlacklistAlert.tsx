import { AlertTriangle, ShieldX, ShieldAlert, Shield, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type ThreatLevel = "low" | "medium" | "high" | "critical";

interface BlacklistEntry {
  id: number;
  fullName: string;
  idNumber: string;
  threatLevel: ThreatLevel;
  reason: string;
  notes?: string | null;
  addedByName?: string | null;
  createdAt: Date | string;
}

interface BlacklistAlertProps {
  entry: BlacklistEntry;
  onRequestOverride?: () => void;
  isAdmin?: boolean;
  className?: string;
}

const threatConfig: Record<ThreatLevel, {
  label: string;
  bg: string;
  border: string;
  text: string;
  badgeBg: string;
  icon: React.ReactNode;
  pulse: boolean;
}> = {
  critical: {
    label: "CRITICAL THREAT",
    bg: "bg-red-950",
    border: "border-red-500",
    text: "text-red-100",
    badgeBg: "bg-red-600 text-white",
    icon: <ShieldX size={28} className="text-red-400" />,
    pulse: true,
  },
  high: {
    label: "HIGH THREAT",
    bg: "bg-red-900",
    border: "border-red-400",
    text: "text-red-100",
    badgeBg: "bg-red-500 text-white",
    icon: <ShieldAlert size={28} className="text-red-300" />,
    pulse: true,
  },
  medium: {
    label: "MEDIUM THREAT",
    bg: "bg-amber-900",
    border: "border-amber-400",
    text: "text-amber-100",
    badgeBg: "bg-amber-500 text-white",
    icon: <AlertTriangle size={28} className="text-amber-300" />,
    pulse: false,
  },
  low: {
    label: "LOW THREAT",
    bg: "bg-yellow-900",
    border: "border-yellow-400",
    text: "text-yellow-100",
    badgeBg: "bg-yellow-500 text-black",
    icon: <Shield size={28} className="text-yellow-300" />,
    pulse: false,
  },
};

export default function BlacklistAlert({ entry, onRequestOverride, isAdmin, className }: BlacklistAlertProps) {
  const cfg = threatConfig[entry.threatLevel] ?? threatConfig.medium;

  return (
    <div className={cn(
      "rounded-xl border-2 p-5 space-y-4",
      cfg.bg, cfg.border, cfg.text,
      className
    )}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className={cn("shrink-0 mt-0.5", cfg.pulse && "animate-pulse")}>
          {cfg.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-base tracking-wide">WATCHLIST ALERT — ENTRY DENIED</span>
            <Badge className={cn("text-xs font-bold tracking-wider", cfg.badgeBg)}>
              {cfg.label}
            </Badge>
          </div>
          <p className="text-sm mt-1 opacity-90">
            This individual is on the security watchlist. Entry must not be permitted without explicit authorisation.
          </p>
        </div>
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-black/20 rounded-lg p-4">
        <div>
          <p className="text-xs opacity-60 uppercase tracking-wider mb-0.5">Full Name</p>
          <p className="font-semibold">{entry.fullName}</p>
        </div>
        <div>
          <p className="text-xs opacity-60 uppercase tracking-wider mb-0.5">ID Number</p>
          <p className="font-semibold font-mono">{entry.idNumber}</p>
        </div>
        <div className="sm:col-span-2">
          <p className="text-xs opacity-60 uppercase tracking-wider mb-0.5">Reason for Listing</p>
          <p className="text-sm">{entry.reason}</p>
        </div>
        {entry.notes && (
          <div className="sm:col-span-2">
            <p className="text-xs opacity-60 uppercase tracking-wider mb-0.5">Intelligence Notes</p>
            <p className="text-sm opacity-80">{entry.notes}</p>
          </div>
        )}
        <div>
          <p className="text-xs opacity-60 uppercase tracking-wider mb-0.5">Added By</p>
          <p className="text-sm">{entry.addedByName ?? "System"}</p>
        </div>
        <div>
          <p className="text-xs opacity-60 uppercase tracking-wider mb-0.5">Date Listed</p>
          <p className="text-sm">{new Date(entry.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-xs opacity-70">
          <Info size={13} />
          <span>Contact your commanding officer or security admin if entry is required.</span>
        </div>
        {isAdmin && onRequestOverride && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onRequestOverride}
            className="ml-auto border-current text-current hover:bg-white/10 shrink-0"
          >
            Admin Override
          </Button>
        )}
      </div>
    </div>
  );
}
