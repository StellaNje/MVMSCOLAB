
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings, Save, ShieldAlert, Timer, Users } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { PageLoader, CardSkeleton } from "@/components/LoadingSpinner";
import ApiErrorState from "@/components/ApiErrorState";
import { motion } from "framer-motion";

export default function Configuration() {
    const { user } = useAuth();
    const utils = trpc.useUtils();
    const isAdmin = user?.role === "admin";

    const { data: config, isLoading, error } = trpc.config.get.useQuery(undefined, {
        enabled: isAdmin,
    });

    const [form, setForm] = useState({
        qrExpiryHours: 24,
        sessionTimeoutMinutes: 30,
        maxFailedLoginAttempts: 5,
        lockoutDurationMinutes: 15,
        requireAdminApprovalForContractors: true,
        strictIdMatching: false,
    });

    useEffect(() => {
        if (config) setForm(config);
    }, [config]);

    const updateMutation = trpc.config.update.useMutation({
        onSuccess: (newConfig) => {
            toast.success("System configuration updated successfully.");
            utils.config.get.setData(undefined, newConfig);
        },
        onError: (e) => toast.error(e.message),
    });

    if (!isAdmin) {
        return (
            <>
                <div className="flex flex-col items-center justify-center h-64 text-muted-foreground gap-3">
                    <ShieldAlert size={40} className="opacity-30" />
                    <p className="text-sm">Access restricted to system administrators only.</p>
                </div>
            </>
        );
    }

    if (isLoading) {
        return (
            <>
                <div className="space-y-6">
                    <div><h1 className="text-2xl font-bold flex items-center gap-2"><Settings size={22} className="text-primary" />System Configuration</h1></div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6"><CardSkeleton rows={5} /><CardSkeleton rows={5} /></div>
                </div>
            </>
        );
    }

    if (error) {
        return <><ApiErrorState error={error} onRetry={() => utils.config.get.invalidate()} /></>;
    }

    const handleSave = () => {
        updateMutation.mutate(form);
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        show: {
            opacity: 1,
            transition: { staggerChildren: 0.1 },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 10 },
        show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
    };

    return (
        <>
            <div className="space-y-6 max-w-5xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Settings size={22} className="text-primary" />
                            System Configuration
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Manage global parameters, security policies, and application behaviors. Changes are audited.
                        </p>
                    </div>
                    <Button onClick={handleSave} disabled={updateMutation.isPending} className="self-start sm:self-auto">
                        <Save size={16} className="mr-2" />
                        {updateMutation.isPending ? "Saving..." : "Save Configuration"}
                    </Button>
                </div>

                <motion.div variants={containerVariants} initial="hidden" animate="show" className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Security Policies */}
                    <motion.div variants={itemVariants}>
                        <Card className="border-border shadow-sm h-full">
                            <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
                                <CardTitle className="text-base flex items-center gap-2"><ShieldAlert size={16} className="text-primary" />Security & Authentication Policies</CardTitle>
                                <CardDescription>Military standard STIG parameter compliance.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6 pt-6">
                                <div className="space-y-3">
                                    <div className="flex flex-col gap-1">
                                        <Label className="text-sm">Session Timeout (Minutes)</Label>
                                        <p className="text-xs text-muted-foreground mb-1">Inactivity period before requiring re-authentication.</p>
                                        <Input
                                            type="number"
                                            value={form.sessionTimeoutMinutes}
                                            onChange={e => setForm({ ...form, sessionTimeoutMinutes: Number(e.target.value) })}
                                            min={5} max={1440}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex flex-col gap-1">
                                        <Label className="text-sm">Max Failed Login Attempts</Label>
                                        <p className="text-xs text-muted-foreground mb-1">Threshold for temporary account lockout.</p>
                                        <Input
                                            type="number"
                                            value={form.maxFailedLoginAttempts}
                                            onChange={e => setForm({ ...form, maxFailedLoginAttempts: Number(e.target.value) })}
                                            min={3} max={10}
                                        />
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div className="flex flex-col gap-1">
                                        <Label className="text-sm">Lockout Duration (Minutes)</Label>
                                        <p className="text-xs text-muted-foreground mb-1">Time an account remains locked after max attempts.</p>
                                        <Input
                                            type="number"
                                            value={form.lockoutDurationMinutes}
                                            onChange={e => setForm({ ...form, lockoutDurationMinutes: Number(e.target.value) })}
                                            min={5} max={1440}
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between mt-2 pt-4 border-t border-border/50">
                                    <div className="space-y-0.5 pr-4">
                                        <Label className="text-sm">Strict ID Matching</Label>
                                        <p className="text-xs text-muted-foreground">Enforce exact ID format validation across all forms.</p>
                                    </div>
                                    <Switch
                                        checked={form.strictIdMatching}
                                        onCheckedChange={(v) => setForm({ ...form, strictIdMatching: v })}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Operational Parameters */}
                    <motion.div variants={itemVariants}>
                        <Card className="border-border shadow-sm h-full">
                            <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
                                <CardTitle className="text-base flex items-center gap-2"><Timer size={16} className="text-primary" />Operational Parameters</CardTitle>
                                <CardDescription>Gate access and visitor processing settings.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6 pt-6">
                                <div className="space-y-3">
                                    <div className="flex flex-col gap-1">
                                        <Label className="text-sm">QR Code Expiry (Hours)</Label>
                                        <p className="text-xs text-muted-foreground mb-1">Validity window for generated visitor Gate Passes.</p>
                                        <Input
                                            type="number"
                                            value={form.qrExpiryHours}
                                            onChange={e => setForm({ ...form, qrExpiryHours: Number(e.target.value) })}
                                            min={1} max={168}
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center justify-between mt-2 pt-4 border-t border-border/50">
                                    <div className="space-y-0.5 pr-4">
                                        <Label className="text-sm">Admin Approval for Contractors</Label>
                                        <p className="text-xs text-muted-foreground">Require super-admin approval before a Contractor is marked Active.</p>
                                    </div>
                                    <Switch
                                        checked={form.requireAdminApprovalForContractors}
                                        onCheckedChange={(v) => setForm({ ...form, requireAdminApprovalForContractors: v })}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                </motion.div>
            </div>
        </>
    );
}
