
import { trpc } from "@/lib/trpc";
import { formatDateTime, formatStatus, getStatusBadgeClass } from "@/lib/utils";
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { CardSkeleton, TableSkeleton } from "@/components/LoadingSpinner";
import ApiErrorState from "@/components/ApiErrorState";
import {
  Activity, AlertTriangle, CheckCircle2, ClipboardList,
  Clock, HardHat, RefreshCw, ShieldCheck, TrendingUp,
  UserCheck, Users, UserX
} from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from "recharts";

const KDF_LOGO = "https://d2xsxph8kpxj0f.cloudfront.net/310519663040608424/D9HyU32rbzwGnoTxapoVoq/KDF_71e1d833.png";

export default function Dashboard() {
  const { user } = useAuth();
  const [lastRefresh, setLastRefresh] = useState(new Date());

  /* ── Data queries — all auto-refresh every 30 s ── */
  const { data: stats, refetch: refetchStats, isLoading: loadingStats, error: statsError } = trpc.visits.stats.useQuery(undefined, { refetchInterval: 30000 });
  const { data: contractorStats, refetch: refetchCStats, isLoading: loadingCStats } = trpc.contractorVisits.stats.useQuery(undefined, { refetchInterval: 30000 });
  const { data: activeVisits = [], refetch: refetchActive, isLoading: loadingActive, error: activeError } = trpc.visits.active.useQuery(undefined, { refetchInterval: 30000 });
  const { data: activeContractors = [], refetch: refetchAC, isLoading: loadingAC } = trpc.contractorVisits.active.useQuery(undefined, { refetchInterval: 30000 });
  const { data: dailyCounts = [] } = trpc.reports.dailyCounts.useQuery({ days: 14 }, { refetchInterval: 60000 });
  const { data: pending = [], isLoading: loadingPending } = trpc.preRegistrations.pending.useQuery(undefined, { refetchInterval: 30000 });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isMainLoading = loadingStats || loadingCStats;

  /* ── Combined on-site count ── */
  const visitorsOnSite = stats?.checkedIn ?? 0;
  const contractorsOnSite = contractorStats?.onSite ?? 0;
  const totalOnSite = visitorsOnSite + contractorsOnSite;

  /* ── Chart data — visitors only (contractor daily data not yet tracked) ── */
  const chartData = dailyCounts.map((d: any) => ({
    date: new Date(d.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
    Visitors: Number(d.count),
  }));

  /* ── Manual refresh ── */
  function handleRefresh() {
    setIsRefreshing(true);
    Promise.all([refetchStats(), refetchCStats(), refetchActive(), refetchAC()])
      .finally(() => { setIsRefreshing(false); setLastRefresh(new Date()); });
  }

  /* ── KPI cards ── */
  const kpiCards = [
    {
      label: "Total On-Site",
      value: totalOnSite,
      sub: `${visitorsOnSite} visitors · ${contractorsOnSite} contractors`,
      icon: <Users size={22} />,
      accent: "var(--kdf-navy)",
      accentClass: "kdf-card-accent",
    },
    {
      label: "Visitors On-Site",
      value: visitorsOnSite,
      sub: `${stats?.today ?? 0} arrived today`,
      icon: <UserCheck size={22} />,
      accent: "var(--kdf-sky)",
      accentClass: "kdf-card-accent-sky",
    },
    {
      label: "Contractors On-Site",
      value: contractorsOnSite,
      sub: `${contractorStats?.todayVisits ?? 0} visits today`,
      icon: <HardHat size={22} />,
      accent: "var(--kdf-gold)",
      accentClass: "kdf-card-accent",
      accentStyle: { borderLeftColor: "var(--kdf-gold)" },
    },
    {
      label: "Pending Arrivals",
      value: pending.length,
      sub: "Pre-registered, awaiting check-in",
      icon: <Clock size={22} />,
      accent: "var(--kdf-crimson)",
      accentClass: "kdf-card-accent-red",
    },
    {
      label: "Active Contracts",
      value: contractorStats?.activeContracts ?? 0,
      sub: `${contractorStats?.expiringSoon ?? 0} expiring within 7 days`,
      icon: <ClipboardList size={22} />,
      accent: "var(--kdf-green)",
      accentClass: "kdf-card-accent-green",
    },
    {
      label: "Total Visits (All Time)",
      value: stats?.total ?? 0,
      sub: "Cumulative visitor records",
      icon: <Activity size={22} />,
      accent: "var(--kdf-navy)",
      accentClass: "kdf-card-accent",
    },
  ];

  return (
    <>
      <div className="space-y-6">

        {/* ── KDF Header Banner ── */}
        <div className="rounded-xl overflow-hidden shadow-md military-gradient">
          {/* Flag stripe top */}
          <div className="h-1 flex">
            <div className="flex-1" style={{ background: "var(--kdf-crimson)" }} />
            <div className="flex-1" style={{ background: "var(--kdf-sky)" }} />
            <div className="flex-1" style={{ background: "var(--kdf-navy)" }} />
          </div>
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center shadow-lg flex-shrink-0"
                style={{ outline: "3px solid var(--kdf-gold)", outlineOffset: "2px" }}>
                <img src={KDF_LOGO} alt="KDF" className="w-14 h-14 object-contain" />
              </div>
              <div>
                <p className="font-military text-xs tracking-widest text-white/70">KENYA DEFENCE FORCES</p>
                <h1 className="text-xl font-bold text-white leading-tight">Visitor Management System</h1>
                <p className="text-sm text-white/70 mt-0.5">
                  Welcome, <span className="text-white font-semibold">{user?.rank ? `${user.rank} ` : ""}{user?.name}</span>
                  {" "}&mdash; {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </p>
              </div>
            </div>

            <div className="sm:ml-auto flex flex-wrap items-center gap-2">
              {/* Live indicator */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 text-white text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                LIVE · {lastRefresh.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </div>
              <button onClick={handleRefresh} disabled={isRefreshing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs transition-colors disabled:opacity-50">
                <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
                {isRefreshing ? "Refreshing..." : "Refresh"}
              </button>
              {(user?.role === "gate_personnel" || user?.role === "admin") && (
                <Button asChild size="sm" className="text-xs h-8 text-white border-white/30 bg-white/10 hover:bg-white/20" variant="outline">
                  <Link href="/gate-control"><span className="flex items-center gap-1.5"><ShieldCheck size={13} />Gate Control</span></Link>
                </Button>
              )}
              {(user?.role === "officer" || user?.role === "admin") && (
                <Button asChild size="sm" className="text-xs h-8" style={{ background: "var(--kdf-gold)", color: "#000" }}>
                  <Link href="/pre-registration"><span className="flex items-center gap-1.5"><ClipboardList size={13} />Pre-Register</span></Link>
                </Button>
              )}
            </div>
          </div>
          {/* Flag stripe bottom */}
          <div className="h-1 flex">
            <div className="flex-1" style={{ background: "var(--kdf-crimson)" }} />
            <div className="flex-1" style={{ background: "var(--kdf-sky)" }} />
            <div className="flex-1" style={{ background: "var(--kdf-navy)" }} />
          </div>
        </div>

        {/* ── KPI Cards ── */}
        {statsError ? (
          <ApiErrorState error={statsError} onRetry={() => refetchStats()} compact />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {kpiCards.map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: i * 0.06, duration: 0.35, ease: "easeOut" }}
              >
                <Card
                  className={`border-border shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 ${card.accentClass}`}
                  style={card.accentStyle}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider leading-tight">{card.label}</p>
                        <p className="text-3xl font-bold mt-1 text-foreground">
                          {isMainLoading ? <span className="inline-block w-12 h-8 bg-muted animate-pulse rounded" /> : card.value}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 leading-tight">{card.sub}</p>
                      </div>
                      <div className="p-2 rounded-lg flex-shrink-0" style={{ background: card.accent + "18", color: card.accent }}>
                        {card.icon}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* ── Expiry warning ── */}
        {(contractorStats?.expiringSoon ?? 0) > 0 && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg border"
            style={{ background: "oklch(0.98 0.02 75)", borderColor: "var(--kdf-gold)", color: "oklch(0.35 0.12 75)" }}>
            <AlertTriangle size={16} className="flex-shrink-0" />
            <p className="text-sm font-medium">
              <strong>{contractorStats?.expiringSoon}</strong> contractor contract{contractorStats?.expiringSoon === 1 ? "" : "s"} expiring within 7 days.{" "}
              <Link href="/contractors"><span className="underline cursor-pointer">Review now</span></Link>
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Trend Chart ── */}
          <Card className="lg:col-span-2 border-border shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <TrendingUp size={16} style={{ color: "var(--kdf-crimson)" }} />
                Visitor Activity — Last 14 Days
              </CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={230}>
                  <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="visGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--kdf-navy)" stopOpacity={0.18} />
                        <stop offset="95%" stopColor="var(--kdf-navy)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                    <Tooltip
                      contentStyle={{
                        background: "var(--color-card)",
                        border: "1px solid var(--color-border)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Area
                      type="monotone"
                      dataKey="Visitors"
                      stroke="var(--kdf-navy)"
                      strokeWidth={2.5}
                      fill="url(#visGrad)"
                      dot={{ r: 3, fill: "var(--kdf-navy)" }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[230px] flex items-center justify-center text-muted-foreground text-sm">
                  No visit data available yet
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Pending Arrivals ── */}
          <Card className="border-border shadow-sm kdf-card-accent-red">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Clock size={16} style={{ color: "var(--kdf-crimson)" }} />
                  Pending Arrivals
                </span>
                <Badge variant="outline" className="text-xs">{pending.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {pending.length === 0 ? (
                <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                  <CheckCircle2 size={28} className="mx-auto mb-2 text-emerald-400" />
                  No pending arrivals
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {pending.slice(0, 6).map((pr: any) => (
                    <div key={pr.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{pr.visitorName}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            For: {pr.officerRank ? `${pr.officerRank} ` : ""}{pr.officerName}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {new Date(pr.expectedDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
                            {pr.expectedTimeFrom && ` at ${pr.expectedTimeFrom}`}
                          </p>
                        </div>
                        <Badge className={`text-xs shrink-0 ${getStatusBadgeClass(pr.status)}`}>
                          {formatStatus(pr.status)}
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {pending.length > 6 && (
                    <div className="px-4 py-2 text-center">
                      <Link href="/pre-registration">
                        <span className="text-xs hover:underline cursor-pointer" style={{ color: "var(--kdf-crimson)" }}>
                          View all {pending.length} pending
                        </span>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Active Visitors Table ── */}
        <Card className="border-border shadow-sm kdf-card-accent-sky">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              <span className="flex items-center gap-2">
                <UserCheck size={16} style={{ color: "var(--kdf-sky)" }} />
                Visitors Currently On-Site
                <Badge className="text-xs ml-1 text-white" style={{ background: "var(--kdf-sky)" }}>{activeVisits.length}</Badge>
              </span>
              <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                <Link href="/visitors"><span>View All</span></Link>
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingActive ? (
              <TableSkeleton cols={6} rows={4} />
            ) : activeError ? (
              <ApiErrorState error={activeError} onRetry={() => refetchActive()} compact className="m-4" />
            ) : activeVisits.length === 0 ? (
              <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                <UserX size={28} className="mx-auto mb-2 text-muted-foreground/40" />
                No visitors currently on-site
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border" style={{ background: "oklch(0.95 0.01 220)" }}>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">Visitor</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider hidden sm:table-cell">ID Number</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider hidden md:table-cell">Vehicle</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">Host Officer</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider hidden lg:table-cell">Time In</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {activeVisits.slice(0, 10).map((row: any) => (
                      <tr key={row.visit.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium">{row.visitor?.fullName ?? "—"}</p>
                            <p className="text-xs text-muted-foreground">{row.visitor?.mobileNumber ?? ""}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground">{row.visitor?.idNumber ?? "—"}</td>
                        <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{row.visit.vehicleRegNumber ?? "—"}</td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-xs">{row.visit.hostRank ? `${row.visit.hostRank} ` : ""}{row.visit.hostName ?? "—"}</p>
                            <p className="text-xs text-muted-foreground">{row.visit.hostServiceNumber ?? ""}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground text-xs">{formatDateTime(row.visit.timeIn)}</td>
                        <td className="px-4 py-3">
                          <Badge className={`text-xs ${getStatusBadgeClass(row.visit.status)}`}>
                            {formatStatus(row.visit.status)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Active Contractors Table ── */}
        <Card className="border-border shadow-sm" style={{ borderLeft: "4px solid var(--kdf-gold)" }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              <span className="flex items-center gap-2">
                <HardHat size={16} style={{ color: "var(--kdf-gold)" }} />
                Contractors Currently On-Site
                <Badge className="text-xs ml-1 text-black" style={{ background: "var(--kdf-gold)" }}>{activeContractors.length}</Badge>
              </span>
              <Button asChild variant="ghost" size="sm" className="text-xs h-7">
                <Link href="/contractors"><span>View All</span></Link>
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loadingAC ? (
              <TableSkeleton cols={5} rows={3} />
            ) : activeContractors.length === 0 ? (
              <div className="px-4 py-8 text-center text-muted-foreground text-sm">
                <HardHat size={28} className="mx-auto mb-2 text-muted-foreground/40" />
                No contractors currently on-site
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border" style={{ background: "oklch(0.97 0.02 75)" }}>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">Contractor</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider hidden sm:table-cell">Gate Pass</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider hidden md:table-cell">Vehicle</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider hidden lg:table-cell">Time In</th>
                      <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {activeContractors.slice(0, 8).map((cv: any) => (
                      <tr key={cv.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-medium">{cv.contractorName ?? `Contractor #${cv.contractorId}`}</p>
                          <p className="text-xs text-muted-foreground">{cv.processedByName ? `Processed by ${cv.processedByName}` : ""}</p>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell text-muted-foreground font-mono text-xs">{cv.gatePassCode ?? "—"}</td>
                        <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{cv.vehicleRegNumber ?? "—"}</td>
                        <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground text-xs">{formatDateTime(cv.timeIn)}</td>
                        <td className="px-4 py-3">
                          <Badge className="text-xs bg-emerald-100 text-emerald-800">On-Site</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </>
  );
}
