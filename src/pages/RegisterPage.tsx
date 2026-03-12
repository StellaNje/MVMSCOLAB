import { Shield, Loader2, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function RegisterPage() {
    const [, setLocation] = useLocation();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        serviceNumber: "",
        rank: "",
        unit: "",
        role: "officer" as "officer" | "gate_personnel",
    });

    const registerMutation = trpc.register.submit.useMutation({
        onSuccess: (data) => {
            toast.success(data.message);
            setLocation("/login");
        },
        onError: (error) => {
            toast.error(error.message || "Registration failed. Please check your inputs.");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.email.match(/^.*@(army|navy|airforce|marines)\.mil$|.*\.gov$/)) {
            toast.error("Invalid email. Must use a valid .mil or .gov address.");
            return;
        }
        registerMutation.mutate(formData);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.id]: e.target.value }));
    };

    return (
        <>
            <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="bg-card rounded-2xl shadow-2xl p-8 w-full max-w-md mx-auto"
            >
                <div className="mb-6">
                    <Link href="/login" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Login
                    </Link>
                </div>

                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.15, duration: 0.4, type: "spring", stiffness: 200 }}
                    className="text-center mb-6"
                >
                    <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-primary text-primary-foreground">
                        <Shield size={32} />
                    </div>
                    <h1 className="text-2xl font-bold text-foreground">Personnel Registration</h1>
                    <p className="text-sm text-muted-foreground mt-1">Request MVMS System Access</p>
                </motion.div>

                <motion.form
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.3 }}
                    onSubmit={handleSubmit}
                    className="space-y-4"
                >
                    <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input id="name" required placeholder="e.g. John Doe" value={formData.name} onChange={handleChange} disabled={registerMutation.isLoading} />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="email">Military Email (.mil / .gov)</Label>
                        <Input id="email" type="email" required placeholder="john.doe@army.mil" value={formData.email} onChange={handleChange} disabled={registerMutation.isLoading} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="serviceNumber">Service Number</Label>
                            <Input id="serviceNumber" required placeholder="KA00001" value={formData.serviceNumber} onChange={handleChange} disabled={registerMutation.isLoading} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="rank">Rank / Grade</Label>
                            <Select value={formData.rank} onValueChange={(val) => setFormData(prev => ({ ...prev, rank: val }))} disabled={registerMutation.isLoading}>
                                <SelectTrigger id="rank">
                                    <SelectValue placeholder="Select Rank" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Private">Private</SelectItem>
                                    <SelectItem value="Corporal">Corporal</SelectItem>
                                    <SelectItem value="Sergeant">Sergeant</SelectItem>
                                    <SelectItem value="Lieutenant">Lieutenant</SelectItem>
                                    <SelectItem value="Captain">Captain</SelectItem>
                                    <SelectItem value="Major">Major</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="unit">Assigned Unit</Label>
                        <Input id="unit" required placeholder="e.g. Alpha Company, 1st Battalion" value={formData.unit} onChange={handleChange} disabled={registerMutation.isLoading} />
                    </div>

                    <div className="space-y-2">
                        <Label>Requested Role</Label>
                        <div className="grid grid-cols-2 gap-4">
                            <Button
                                type="button"
                                variant={formData.role === "officer" ? "default" : "outline"}
                                className="w-full"
                                onClick={() => setFormData(prev => ({ ...prev, role: "officer" }))}
                                disabled={registerMutation.isLoading}
                            >
                                Sponsor (Officer)
                            </Button>
                            <Button
                                type="button"
                                variant={formData.role === "gate_personnel" ? "default" : "outline"}
                                className="w-full"
                                onClick={() => setFormData(prev => ({ ...prev, role: "gate_personnel" }))}
                                disabled={registerMutation.isLoading}
                            >
                                Gate Guard
                            </Button>
                        </div>
                    </div>

                    <Button
                        type="submit"
                        className="w-full h-11 text-base font-medium mt-6"
                        disabled={registerMutation.isLoading}
                    >
                        {registerMutation.isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Submitting Registration...
                            </>
                        ) : (
                            "Submit Registration"
                        )}
                    </Button>
                </motion.form>
            </motion.div>
        </>
    );
}
