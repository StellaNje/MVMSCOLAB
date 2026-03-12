import { trpc } from "@/lib/trpc";
import { formatDateTime, getRoleBadgeClass, getRoleLabel } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { TableSkeleton } from "@/components/LoadingSpinner";
import ApiErrorState from "@/components/ApiErrorState";

export default function AdminPendingUsers() {
    const utils = trpc.useUtils();
    const { data: pendingUsers = [], isLoading, error, refetch } = trpc.users.getPending.useQuery();

    const approveMutation = trpc.users.approve.useMutation({
        onSuccess: (data) => {
            toast.success(data.message);
            utils.users.getPending.invalidate();
            utils.users.list.invalidate();
        },
        onError: (e) => toast.error(e.message),
    });

    const denyMutation = trpc.users.deny.useMutation({
        onSuccess: (data) => {
            toast.success(data.message);
            utils.users.getPending.invalidate();
        },
        onError: (e) => toast.error(e.message),
    });

    const handleApprove = (userId: number) => {
        approveMutation.mutate({ userId });
    };

    const handleDeny = (userId: number) => {
        if (confirm("Are you sure you want to deny this registration request?")) {
            denyMutation.mutate({ userId });
        }
    };

    if (isLoading) {
        return <TableSkeleton cols={8} rows={3} />;
    }

    if (error) {
        return <ApiErrorState error={error} onRetry={() => refetch()} className="m-4" />;
    }

    if (pendingUsers.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <CheckCircle2 size={48} className="mb-4 text-muted/50" />
                <p>No pending registration requests.</p>
                <p className="text-sm">You're all caught up!</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-border bg-muted/30">
                        {["Name", "Email", "Service No.", "Rank", "Unit", "Role", "Status", "Actions"].map((h) => (
                            <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {pendingUsers.map((u: any, i: number) => (
                        <motion.tr
                            key={u.id}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.03 }}
                            className="hover:bg-muted/20 transition-colors"
                        >
                            <td className="px-4 py-3 font-medium">{u.name ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.email ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{u.serviceNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.rank ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.unit ?? "—"}</td>
                            <td className="px-4 py-3">
                                <Badge className={`text-xs ${getRoleBadgeClass(u.role)}`}>{getRoleLabel(u.role)}</Badge>
                            </td>
                            <td className="px-4 py-3">
                                <Badge variant="outline" className="text-xs bg-amber-50 text-amber-600 border-amber-200">
                                    <Loader2 size={10} className="mr-1 animate-spin inline-block" /> Pending
                                </Badge>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <Button
                                        size="sm"
                                        variant="default"
                                        className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                        onClick={() => handleApprove(u.id)}
                                        disabled={approveMutation.isPending || denyMutation.isPending}
                                    >
                                        <CheckCircle2 size={14} className="mr-1" /> Approve
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200"
                                        onClick={() => handleDeny(u.id)}
                                        disabled={approveMutation.isPending || denyMutation.isPending}
                                    >
                                        <XCircle size={14} className="mr-1" /> Deny
                                    </Button>
                                </div>
                            </td>
                        </motion.tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
