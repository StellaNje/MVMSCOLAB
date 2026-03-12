import { Shield, Loader2, KeyRound } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function SetupPasswordPage() {
    const [, setLocation] = useLocation();
    const [token, setToken] = useState<string | null>(null);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const t = params.get("token");
        if (t) {
            setToken(t);
        } else {
            toast.error("Invalid activation link. Missing security token.");
            setLocation("/login");
        }
    }, [setLocation]);

    const setupMutation = trpc.auth.setupPassword.useMutation({
        onSuccess: (data: any) => {
            toast.success(data.message);
            setLocation("/login");
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to setup password.");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        if (password !== confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }
        if (password.length < 8) {
            toast.error("Password must be at least 8 characters.");
            return;
        }
        setupMutation.mutate({ token, password });
    };

    if (!token) return null;

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="bg-card rounded-2xl shadow-2xl p-8 w-full max-w-sm mx-auto"
            >
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.15, duration: 0.4, type: "spring", stiffness: 200 }}
                    className="text-center mb-6"
                >
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-primary text-primary-foreground">
                        <KeyRound size={32} />
                    </div>
                    <h1 className="text-2xl font-bold text-foreground">Secure Activation</h1>
                    <p className="text-sm text-muted-foreground mt-1">Set your permanent password to activate your approved account.</p>
                </motion.div>

                <motion.form
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.3 }}
                    onSubmit={handleSubmit}
                    className="space-y-4"
                >
                    <div className="space-y-2">
                        <Label htmlFor="password">New Password</Label>
                        <Input
                            id="password"
                            type="password"
                            required
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={setupMutation.isLoading}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm Password</Label>
                        <Input
                            id="confirmPassword"
                            type="password"
                            required
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            disabled={setupMutation.isLoading}
                        />
                    </div>

                    <Button
                        type="submit"
                        className="w-full h-11 text-base font-medium mt-6"
                        disabled={setupMutation.isLoading}
                    >
                        {setupMutation.isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Activating...
                            </>
                        ) : (
                            "Activate Account"
                        )}
                    </Button>
                </motion.form>
            </motion.div>
        </>
    );
}
