
import GatePassButton from "@/components/GatePassButton";
import { trpc } from "@/lib/trpc";
import { formatDateTime, formatStatus, getStatusBadgeClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileBarChart2, Download, Shield } from "lucide-react";
import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area
} from "recharts";
import { useAuth } from "@/_core/hooks/useAuth";
import { PageLoader, CardSkeleton, TableSkeleton } from "@/components/LoadingSpinner";
import ApiErrorState from "@/components/ApiErrorState";
import { motion } from "framer-motion";

const COLORS = ["#1e3a5f", "#2ecc71", "#f39c12", "#e74c3c", "#9b59b6"];

export default function Reports() {
  const { user } = useAuth();
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().split("T")[0];
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [fromDateObj] = useState(() => new Date(fromDate));
  const [toDateObj] = useState(() => new Date(toDate));

  const { data: stats, isLoading: loadingStats, error: errStats } = trpc.visits.stats.useQuery(undefined, { refetchInterval: 60000 });
  const { data: dailyCountsRaw, isLoading: loadingCounts, error: errCounts } = trpc.reports.dailyCounts.useQuery({ days: 30 });
  const dailyCounts: any[] = Array.isArray(dailyCountsRaw) ? dailyCountsRaw : (dailyCountsRaw as any)?.counts ?? (dailyCountsRaw as any)?.data ?? [];
  const { data: statusBreakdownRaw, isLoading: loadingStatus } = trpc.reports.statusBreakdown.useQuery({ days: 30 });
  const statusBreakdown: any[] = Array.isArray(statusBreakdownRaw) ? statusBreakdownRaw : (statusBreakdownRaw as any)?.breakdown ?? (statusBreakdownRaw as any)?.data ?? [];
  const { data: gatePassStatsRaw, isLoading: loadingGatePass } = trpc.reports.gatePassStats.useQuery({ days: 30 }, { enabled: user?.role === "admin" });
  const gatePassStats: any[] = Array.isArray(gatePassStatsRaw) ? gatePassStatsRaw : (gatePassStatsRaw as any)?.data ?? [];

  const { data: allVisitsRaw, isLoading: loadingVisits } = trpc.visits.list.useQuery({ limit: 500, offset: 0 } as any);
  const allVisits: any[] = Array.isArray(allVisitsRaw) ? allVisitsRaw : (allVisitsRaw as any)?.visits ?? (allVisitsRaw as any)?.data ?? [];
  const { data: auditLogsRaw, isLoading: loadingLogs } = trpc.reports.auditLogs.useQuery(undefined, { enabled: user?.role === "admin" });
  const auditLogs: any[] = Array.isArray(auditLogsRaw) ? auditLogsRaw : (auditLogsRaw as any)?.logs ?? (auditLogsRaw as any)?.data ?? [];

  const chartData = dailyCounts.map((d: any) => ({
    date: new Date(d.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
    visitors: Number(d.count),
  }));

  const pieData = statusBreakdown.map((s: any) => ({
    name: formatStatus(s.status),
    value: Number(s.count),
  }));

  const gatePassBarData = gatePassStats.map((s: any) => ({
    action: s.action.replace("GATE_PASS_", "").replace(/_/g, " "),
    count: Number(s.count),
  }));

  const handleExportCSV = () => {
    const headers = ["Gate Pass", "Visitor Name", "ID Number", "Mobile", "Vehicle", "Host Officer", "Service No", "Rank", "Unit", "Purpose", "Time In", "Time Out", "Status"];
    const rows = allVisits.map((row: any) => [
      row.visit?.gatePassCode ?? "",
      row.visitor?.fullName ?? "",
      row.visitor?.idNumber ?? "",
      row.visitor?.mobileNumber ?? "",
      row.visit?.vehicleRegNumber ?? "",
      row.visit?.hostName ?? "",
      row.visit?.hostServiceNumber ?? "",
      row.visit?.hostRank ?? "",
      row.visit?.hostUnit ?? "",
      row.visit?.purpose ?? "",
      row.visit?.timeIn ? new Date(row.visit.timeIn).toLocaleString() : "",
      row.visit?.timeOut ? new Date(row.visit.timeOut).toLocaleString() : "",
      row.visit?.status ?? "",
    ]);
    const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `mvms-report-${new Date().toISOString().split("T")[0]}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><FileBarChart2 size={22} className="text-primary" />Reports & Analytics</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Comprehensive visitor statistics, trends, and audit trails</p>
          </div>
          <Button variant="outline" onClick={handleExportCSV} className="flex items-center gap-2">
            <Download size={15} />Export CSV
          </Button>
        </div>

        {/* Summary KPIs */}
        {errStats ? (
          <ApiErrorState error={errStats} compact />
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Visits", value: stats?.total ?? 0, color: "text-blue-600", bg: "bg-blue-50" },
              { label: "Currently On-Site", value: stats?.checkedIn ?? 0, color: "text-emerald-600", bg: "bg-emerald-50" },
              { label: "Today's Visits", value: stats?.today ?? 0, color: "text-amber-600", bg: "bg-amber-50" },
              { label: "Pre-Registered", value: stats?.preRegistered ?? 0, color: "text-purple-600", bg: "bg-purple-50" },
            ].map((s, i) => (
              <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className="border-border shadow-sm h-full">
                  <CardContent className="p-4">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{s.label}</p>
                    <p className={`text-3xl font-bold mt-1 ${s.color}`}>
                      {loadingStats ? <span className="inline-block w-12 h-8 bg-muted animate-pulse rounded" /> : s.value}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        <Tabs defaultValue="trends">
          <TabsList className="bg-muted">
            <TabsTrigger value="trends">Visitor Trends</TabsTrigger>
            <TabsTrigger value="breakdown">Status Breakdown</TabsTrigger>
            <TabsTrigger value="log">Visit Log</TabsTrigger>
            {user?.role === "admin" && <TabsTrigger value="audit">Audit Trail</TabsTrigger>}
          </TabsList>

          {/* Trends */}
          <TabsContent value="trends" className="mt-4 space-y-4">
            <Card className="border-border shadow-sm">
              <CardHeader><CardTitle className="text-base">Daily Visitor Count (Last 30 Days)</CardTitle></CardHeader>
              <CardContent>
                {errCounts ? (
                  <ApiErrorState error={errCounts} compact />
                ) : loadingCounts ? (
                  <CardSkeleton rows={8} />
                ) : chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} interval={2} />
                      <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                      <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                      <Area type="monotone" dataKey="visitors" stroke="var(--color-primary)" strokeWidth={2} fill="url(#grad)" name="Visitors" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">No data available</div>
                )}
              </CardContent>
            </Card>
            {user?.role === "admin" && (
              <Card className="border-border shadow-sm grid grid-cols-1">
                <CardHeader><CardTitle className="text-base">Gate Pass Issuance (Last 30 Days)</CardTitle></CardHeader>
                <CardContent>
                  {loadingGatePass ? (
                    <CardSkeleton rows={8} />
                  ) : gatePassBarData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={gatePassBarData} layout="vertical" margin={{ left: 50, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
                        <XAxis type="number" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                        <YAxis type="category" dataKey="action" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} width={120} />
                        <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                        <Bar dataKey="count" fill="#9b59b6" radius={[0, 4, 4, 0]} name="Count" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No gate pass data found</div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Status Breakdown */}
          <TabsContent value="breakdown" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-border shadow-sm">
                <CardHeader><CardTitle className="text-base">Visit Status Distribution</CardTitle></CardHeader>
                <CardContent>
                  {loadingStatus ? (
                    <CardSkeleton rows={8} />
                  ) : pieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={pieData} cx="50%" cy="50%" outerRadius={100} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                          {pieData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">No data available</div>
                  )}
                </CardContent>
              </Card>
              <Card className="border-border shadow-sm">
                <CardHeader><CardTitle className="text-base">Status Counts</CardTitle></CardHeader>
                <CardContent>
                  {loadingStatus ? (
                    <CardSkeleton rows={8} />
                  ) : pieData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={pieData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                        <YAxis tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
                        <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                        <Bar dataKey="value" fill="var(--color-primary)" radius={[4, 4, 0, 0]} name="Count" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-muted-foreground text-sm">No data available</div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Visit Log */}
          <TabsContent value="log" className="mt-4">
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Complete Visit Log</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {allVisits.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-sm">No visits recorded</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {["Gate Pass", "Visitor", "ID Number", "Mobile", "Vehicle", "Host Officer", "Service No.", "Rank", "Time In", "Time Out", "Status", "Actions"].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {allVisits.map((row: any) => (
                          <tr key={row.visit?.id} className="hover:bg-muted/20 transition-colors">
                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.visit?.gatePassCode ?? "—"}</td>
                            <td className="px-4 py-3 font-medium">{row.visitor?.fullName ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visitor?.idNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visitor?.mobileNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visit?.vehicleRegNumber ?? "—"}</td>
                            <td className="px-4 py-3 font-medium">{row.visit?.hostName ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visit?.hostServiceNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visit?.hostRank ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(row.visit?.timeIn)}</td>
                            <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(row.visit?.timeOut)}</td>
                            <td className="px-4 py-3"><Badge className={`text-xs ${getStatusBadgeClass(row.visit?.status ?? "")}`}>{formatStatus(row.visit?.status ?? "")}</Badge></td>
                            <td className="px-4 py-3">
                              {row.visit?.id && <GatePassButton visitId={row.visit.id} gatePassCode={row.visit.gatePassCode} size="sm" label="Pass" />}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Audit Trail */}
          {user?.role === "admin" && (
            <TabsContent value="audit" className="mt-4">
              <Card className="border-border shadow-sm">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Shield size={16} className="text-primary" />System Audit Trail</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {loadingLogs ? (
                    <TableSkeleton cols={5} rows={10} />
                  ) : auditLogs.length === 0 ? (
                    <div className="py-12 text-center text-muted-foreground text-sm">No audit logs</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            {["Timestamp", "User", "Action", "Entity", "Details"].map(h => (
                              <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {auditLogs.map((log: any) => (
                            <tr key={log.id} className="hover:bg-muted/20">
                              <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                              <td className="px-4 py-3 font-medium">{log.userName}</td>
                              <td className="px-4 py-3"><Badge variant="outline" className="text-xs font-mono">{log.action}</Badge></td>
                              <td className="px-4 py-3 text-muted-foreground capitalize">{log.entityType}</td>
                              <td className="px-4 py-3 text-muted-foreground text-xs max-w-[200px] truncate">{log.details ? JSON.stringify(log.details) : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </>
  );
}
