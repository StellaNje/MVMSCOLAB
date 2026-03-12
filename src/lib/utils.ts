import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Gets the human-readable label for a given role ID.
 */
export function getRoleLabel(role: string | undefined): string {
  switch (role) {
    case "admin": return "System Administrator";
    case "officer": return "Military Officer";
    case "gate_personnel": return "Gate Security";
    default: return "System User";
  }
}

export function formatDateTime(dateString: string | Date | undefined | null): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false
  });
}

export function formatDate(dateString: string | Date | undefined | null): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric"
  });
}

export function formatStatus(status: string | undefined | null): string {
  if (!status) return "—";
  return status.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

export function getStatusBadgeClass(status: string | undefined | null): string {
  switch (status) {
    case "approved":
    case "checked_in":
    case "active":
      return "bg-green-100 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300";
    case "denied":
    case "cancelled":
    case "suspended":
    case "blacklisted":
      return "bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300";
    case "pre_registered":
    case "pending":
    case "pending_approval":
      return "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300";
    case "checked_out":
    case "expired":
    case "inactive":
    case "notified":
    case "arrived":
      return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function getRoleBadgeClass(role: string | undefined | null): string {
  switch (role) {
    case "admin":
      return "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300";
    case "officer":
      return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300";
    case "gate_personnel":
      return "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}
