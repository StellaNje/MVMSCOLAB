import { Shield, Loader2, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/_core/hooks/useAuth";
import { useState } from "react";
import { Link, useLocation } from "wouter";

export default function Login() {
  const { login, loginError, loginLoading, isAuthenticated } = useAuth();
  const [serviceNumber, setServiceNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [, setLocation] = useLocation();

  // If already authenticated, redirect to dashboard
  if (isAuthenticated) {
    setLocation("/");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!serviceNumber.trim() || !password.trim()) {
      setError("Service number and password are required.");
      return;
    }

    try {
      await login(serviceNumber.trim(), password);
      setLocation("/");
    } catch (err: any) {
      setError(err?.message ?? "Authentication failed. Check credentials.");
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
        className="bg-card rounded-2xl shadow-2xl p-8 w-full max-w-sm mx-4"
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.4, type: "spring", stiffness: 200 }}
          className="text-center mb-6"
        >
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 bg-primary">
            <Shield size={32} className="text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">MVMS</h1>
          <p className="text-sm text-muted-foreground mt-1">Military Visitor Management System</p>
        </motion.div>

        {/* Login Form */}
        <motion.form
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.3 }}
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="serviceNumber" className="text-sm font-medium">
              Service Number
            </Label>
            <Input
              id="serviceNumber"
              type="text"
              placeholder="e.g. KA00001"
              value={serviceNumber}
              onChange={(e) => setServiceNumber(e.target.value)}
              disabled={loginLoading}
              autoComplete="username"
              autoFocus
              className="h-10"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium">
              Password
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loginLoading}
                autoComplete="current-password"
                className="h-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Animated Error Display */}
          <AnimatePresence mode="wait">
            {(error || loginError) && (
              <motion.div
                key="login-error"
                initial={{ opacity: 0, height: 0, y: -4 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="bg-destructive/10 border border-destructive/30 rounded-lg px-3 py-2"
              >
                <p className="text-sm text-destructive font-medium">{error || loginError}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <Button type="submit" className="w-full h-10" disabled={loginLoading}>
            {loginLoading ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Authenticating...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </motion.form>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className="mt-6 text-center text-sm"
        >
          <span className="text-muted-foreground">Don't have an account? </span>
          <Link href="/register" className="font-medium text-primary hover:border-b hover:border-primary pb-0.5 transition-all">
            Request Access
          </Link>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-xs text-muted-foreground mt-4 text-center"
        >
          Authorized personnel only. All access is monitored and logged.
        </motion.p>
      </motion.div>
    </>
  );
}
