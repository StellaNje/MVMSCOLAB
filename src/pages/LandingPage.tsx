import React from "react";
import { useNavigate } from "react-router-dom";
import { Shield, ShieldCheck, Users, Activity, Lock, CheckCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
            {/* ─── HEADER ───────────────────────────────────────────────────────── */}
            <header className="bg-white border-b shadow-sm sticky top-0 z-50">
                <div className="container mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {/* Military Crest Placeholder */}
                        <div className="w-12 h-12 bg-kdf-navy rounded-full flex items-center justify-center shadow-md">
                            <Shield className="w-6 h-6 text-kdf-gold" />
                        </div>
                        <div>
                            <h1 className="font-military text-2xl text-kdf-navy font-bold leading-tight">
                                MVMS
                            </h1>
                            <p className="text-xs text-slate-500 font-medium tracking-wider uppercase">
                                Secure Base Access • Kenya Defence Forces
                            </p>
                        </div>
                    </div>
                    <div className="hidden md:flex items-center gap-6">
                        <a href="#" className="text-sm font-semibold text-slate-600 hover:text-kdf-navy">Clearance Protocols</a>
                        <a href="#" className="text-sm font-semibold text-slate-600 hover:text-kdf-navy">Command Support</a>
                        <Button
                            variant="outline"
                            className="border-kdf-navy text-kdf-navy hover:bg-slate-50 rounded-md"
                            onClick={() => navigate("/login")}
                        >
                            System Login
                        </Button>
                    </div>
                </div>
            </header>

            {/* ─── HERO SECTION ─────────────────────────────────────────────────── */}
            <section className="relative w-full bg-white">
                <div className="absolute inset-0 military-gradient opacity-100 mix-blend-multiply pointer-events-none"></div>
                {/* Adds a high-tech tactical hash pattern overlay if desired, utilizing KDF colors */}
                <div className="container mx-auto px-6 py-24 relative z-10">
                    <div className="max-w-4xl">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-kdf-navy/20 border border-kdf-sky/30 text-kdf-sky text-xs font-bold uppercase tracking-widest mb-6">
                            <Lock className="w-3 h-3" />
                            DISA STIG Level 1 Compliant
                        </div>
                        <h1 className="text-5xl md:text-7xl font-military font-bold text-white mb-6 leading-tight drop-shadow-lg">
                            CONTROL VISITOR FLOW. <br />
                            <span className="text-kdf-gold">SECURE THE INSTALLATION.</span>
                        </h1>
                        <p className="text-lg md:text-xl text-slate-200 mb-10 max-w-2xl font-medium leading-relaxed drop-shadow-md">
                            Zero Trust Architecture and Mission-Critical Security for Strategic Installations. Ensure situational awareness and base integrity at all times.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4">
                            <Button
                                onClick={() => navigate("/login")}
                                size="lg"
                                className="bg-kdf-gold hover:bg-yellow-500 text-kdf-navy font-bold text-lg h-14 px-8 rounded-md shadow-lg border border-yellow-400 transition-all hover:scale-105"
                            >
                                <ShieldCheck className="mr-2 w-5 h-5" />
                                Guard Console
                            </Button>
                            <Button
                                onClick={() => navigate("/register")}
                                size="lg"
                                className="bg-white hover:bg-slate-100 text-kdf-navy font-bold text-lg h-14 px-8 rounded-md shadow-lg transition-all hover:scale-105"
                            >
                                <Users className="mr-2 w-5 h-5" />
                                Soldier Portal
                            </Button>
                            <Button
                                onClick={() => navigate("/login")}
                                size="lg"
                                className="bg-kdf-navy hover:bg-blue-900 text-white font-bold text-lg h-14 px-8 rounded-md shadow-lg border border-blue-800 transition-all hover:scale-105"
                            >
                                <Lock className="mr-2 w-5 h-5" />
                                Admin Dashboard
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── LIVE STATS STRIP ─────────────────────────────────────────────── */}
            <div className="bg-kdf-navy border-y border-blue-900 shadow-inner py-6">
                <div className="container mx-auto px-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-blue-800/50 text-center">
                        <div className="flex flex-col items-center justify-center">
                            <span className="text-kdf-gold text-4xl font-military font-bold tracking-wider mb-1">1,247</span>
                            <span className="text-slate-300 text-xs uppercase font-bold tracking-widest flex items-center gap-2">
                                <Users className="w-4 h-4 text-kdf-sky" /> Visitors Cleared Today
                            </span>
                        </div>
                        <div className="flex flex-col items-center justify-center pt-6 md:pt-0">
                            <span className="text-kdf-crimson text-4xl font-military font-bold tracking-wider mb-1">23</span>
                            <span className="text-slate-300 text-xs uppercase font-bold tracking-widest flex items-center gap-2">
                                <Shield className="w-4 h-4 text-kdf-crimson" /> Active Blacklist Alerts
                            </span>
                        </div>
                        <div className="flex flex-col items-center justify-center pt-6 md:pt-0">
                            <span className="text-kdf-green text-4xl font-military font-bold tracking-wider mb-1">99.9%</span>
                            <span className="text-slate-300 text-xs uppercase font-bold tracking-widest flex items-center gap-2">
                                <Activity className="w-4 h-4 text-kdf-green" /> System Uptime
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* ─── FEATURES GRID ────────────────────────────────────────────────── */}
            <section className="py-24 bg-slate-50 flex-grow">
                <div className="container mx-auto px-6">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-military font-bold text-kdf-navy uppercase tracking-wide">
                            Mission-Critical Workflows
                        </h2>
                        <div className="w-24 h-1 bg-kdf-crimson mx-auto mt-4 mb-4"></div>
                        <p className="text-slate-500 max-w-2xl mx-auto">
                            Engineered for absolute reliability and security at every touchpoint of base operations.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                        {/* Guard Card */}
                        <div className="bg-white rounded-lg shadow-md p-8 kdf-card-accent hover:shadow-lg transition-shadow border border-slate-100">
                            <div className="w-12 h-12 bg-yellow-50 rounded-full flex items-center justify-center mb-6">
                                <ShieldCheck className="w-6 h-6 text-kdf-gold" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3 font-military">Guard Console</h3>
                            <p className="text-slate-600 leading-relaxed text-sm mb-6">
                                Real-time gate access control with rapid ID scanning, instant background checks, and automated vehicle log registration.
                            </p>
                            <a href="#" className="inline-flex items-center text-sm font-bold text-kdf-navy hover:text-kdf-gold uppercase tracking-wider transition-colors">
                                Open Gate Console &rarr;
                            </a>
                        </div>

                        {/* Soldier Card */}
                        <div className="bg-white rounded-lg shadow-md p-8 kdf-card-accent-sky hover:shadow-lg transition-shadow border border-slate-100">
                            <div className="w-12 h-12 bg-sky-50 rounded-full flex items-center justify-center mb-6">
                                <Users className="w-6 h-6 text-kdf-sky" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3 font-military">Soldier Portal</h3>
                            <p className="text-slate-600 leading-relaxed text-sm mb-6">
                                Personnel deployment portal for managing visitor pre-authorizations, guest lists, and receiving instant arrival push notifications.
                            </p>
                            <a href="#" className="inline-flex items-center text-sm font-bold text-kdf-navy hover:text-kdf-sky uppercase tracking-wider transition-colors">
                                Request Visitor &rarr;
                            </a>
                        </div>

                        {/* Admin Card */}
                        <div className="bg-white rounded-lg shadow-md p-8 kdf-card-accent-red hover:shadow-lg transition-shadow border border-slate-100">
                            <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-6">
                                <Activity className="w-6 h-6 text-kdf-crimson" />
                            </div>
                            <h3 className="text-xl font-bold text-slate-900 mb-3 font-military">Command Center</h3>
                            <p className="text-slate-600 leading-relaxed text-sm mb-6">
                                Full visibility into base metrics, centralized blacklist management, automated security audits, and real-time STIG compliance monitoring.
                            </p>
                            <a href="#" className="inline-flex items-center text-sm font-bold text-kdf-navy hover:text-kdf-crimson uppercase tracking-wider transition-colors">
                                Security Audit &rarr;
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── FOOTER ───────────────────────────────────────────────────────── */}
            <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800 mt-auto">
                <div className="container mx-auto px-6">
                    <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6 border-b border-slate-800 pb-8">
                        <div className="flex items-center gap-3 opacity-80 hover:opacity-100 transition-opacity">
                            <div className="w-10 h-10 bg-slate-800 rounded-full flex items-center justify-center">
                                <Shield className="w-5 h-5 text-slate-400" />
                            </div>
                            <div>
                                <h4 className="font-military font-bold text-white tracking-wider">MVMS</h4>
                                <p className="text-xs">Base Security Division</p>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2 text-xs font-mono bg-slate-800/50 px-3 py-1.5 rounded-md border border-slate-700/50">
                                <CheckCircle className="w-3.5 h-3.5 text-kdf-green" /> DISA STIG Compliant
                            </div>
                            <div className="flex items-center gap-2 text-xs font-mono bg-slate-800/50 px-3 py-1.5 rounded-md border border-slate-700/50">
                                <Lock className="w-3.5 h-3.5 text-kdf-sky" /> Air-Gapped Ready
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between items-center text-xs gap-4">
                        <p className="text-slate-500 font-mono">
                            &copy; {new Date().getFullYear()} Republic of Kenya Defence Forces. OFFICIAL USE ONLY.
                        </p>
                        <div className="flex gap-6">
                            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
                            <a href="#" className="hover:text-white transition-colors">Terms of Engagement</a>
                            <a href="#" className="hover:text-white transition-colors">Security Overview</a>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
