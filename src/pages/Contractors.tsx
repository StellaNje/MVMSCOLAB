
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  HardHat, Plus, Search, RefreshCw, Eye, UserX, UserCheck,
  Building2, Phone, Mail, Shield, FileText, AlertTriangle
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Link } from "wouter";

type ClearanceLevel = "unclassified" | "confidential" | "secret" | "top_secret";
type ContractorStatus = "active" | "suspended" | "blacklisted" | "inactive";

const clearanceConfig: Record<ClearanceLevel, { label: string; badge: string }> = {
  unclassified: { label: "Unclassified", badge: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300" },
  confidential: { label: "Confidential", badge: "bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-950 dark:text-blue-300" },
  secret: { label: "Secret", badge: "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300" },
  top_secret: { label: "Top Secret", badge: "bg-red-100 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-300" },
};

const statusConfig: Record<ContractorStatus, { label: string; badge: string }> = {
  active: { label: "Active", badge: "bg-green-100 text-green-700 border-green-300 dark:bg-green-950 dark:text-green-300" },
  suspended: { label: "Suspended", badge: "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300" },
  blacklisted: { label: "Blacklisted", badge: "bg-red-100 text-red-700 border-red-300 dark:bg-red-950 dark:text-red-300" },
  inactive: { label: "Inactive", badge: "bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300" },
};

const emptyForm = {
  fullName: "", idNumber: "", mobileNumber: "", email: "",
  company: "", jobTitle: "", companyAddress: "", companyPhone: "",
  clearanceLevel: "unclassified" as ClearanceLevel, notes: "",
};

export default function Contractors() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const isAdmin = user?.role === "admin";
  const canCreate = user?.role === "admin" || user?.role === "officer";

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [selectedContractor, setSelectedContractor] = useState<any>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data: listData, refetch } = trpc.contractors.list.useQuery(
    { status: statusFilter === "all" ? undefined : statusFilter } as any
  );
  const allContractors: any[] = Array.isArray(listData) ? listData : (listData as any)?.contractors ?? [];

  const { data: searchResults = [] } = trpc.contractors.search.useQuery(
    { query: debouncedSearch },
    { enabled: debouncedSearch.length >= 2 }
  );

  const displayed = debouncedSearch.length >= 2 ? searchResults : allContractors;

  const createMutation = trpc.contractors.create.useMutation({
    onSuccess: () => {
      toast.success("Contractor registered successfully.");
      setForm(emptyForm);
      setCreateOpen(false);
      utils.contractors.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const suspendMutation = trpc.contractors.suspend.useMutation({
    onSuccess: () => {
      toast.success("Contractor suspended.");
      setSuspendReason("");
      setSuspendOpen(false);
      setSelectedContractor(null);
      utils.contractors.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const reinstateMutation = trpc.contractors.reinstate.useMutation({
    onSuccess: () => {
      toast.success("Contractor reinstated.");
      utils.contractors.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const stats = {
    total: allContractors.length,
    active: allContractors.filter((c: any) => c.status === "active").length,
    suspended: allContractors.filter((c: any) => c.status === "suspended").length,
    topSecret: allContractors.filter((c: any) => c.clearanceLevel === "top_secret").length,
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <HardHat size={22} className="text-primary" />
              Contractor Management
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage contractor profiles, recurring access contracts, and clearance levels.
            </p>
          </div>
          {canCreate && (
            <Button onClick={() => setCreateOpen(true)} className="flex items-center gap-2">
              <Plus size={16} />Register Contractor
            </Button>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Total Contractors", value: stats.total, color: "text-foreground" },
            { label: "Active", value: stats.active, color: "text-green-600" },
            { label: "Suspended", value: stats.suspended, color: "text-amber-600" },
            { label: "Top Secret Cleared", value: stats.topSecret, color: "text-red-600" },
          ].map(s => (
            <Card key={s.label} className="border-border shadow-sm">
              <CardContent className="p-4">
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Table */}
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <CardTitle className="text-base">Contractors ({displayed.length})</CardTitle>
              <div className="flex items-center gap-2 ml-auto flex-wrap">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, ID, company..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-8 h-8 text-sm w-60"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-8 text-sm w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="sm" onClick={() => refetch()}>
                  <RefreshCw size={14} />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {displayed.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <HardHat size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No contractors found</p>
                {canCreate && (
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => setCreateOpen(true)}>
                    <Plus size={14} className="mr-1" />Register First Contractor
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {["Full Name", "ID Number", "Company", "Job Title", "Mobile", "Clearance", "Status", "Registered", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {displayed.map((c: any) => {
                      const clr = clearanceConfig[c.clearanceLevel as ClearanceLevel] ?? clearanceConfig.unclassified;
                      const sts = statusConfig[c.status as ContractorStatus] ?? statusConfig.active;
                      return (
                        <tr key={c.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-semibold">{c.fullName}</td>
                          <td className="px-4 py-3 font-mono text-sm">{c.idNumber}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <Building2 size={13} className="text-muted-foreground shrink-0" />
                              <span>{c.company}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{c.jobTitle ?? "—"}</td>
                          <td className="px-4 py-3 text-muted-foreground">{c.mobileNumber ?? "—"}</td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`text-xs ${clr.badge}`}>{clr.label}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant="outline" className={`text-xs ${sts.badge}`}>{sts.label}</Badge>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                            {new Date(c.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1.5">
                              <Link href={`/contractors/${c.id}`}>
                                <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="View Details">
                                  <Eye size={13} />
                                </Button>
                              </Link>
                              {isAdmin && c.status === "active" && (
                                <Button
                                  size="sm" variant="ghost"
                                  className="h-7 w-7 p-0 text-amber-600 hover:text-amber-700"
                                  title="Suspend"
                                  onClick={() => { setSelectedContractor(c); setSuspendOpen(true); }}
                                >
                                  <UserX size={13} />
                                </Button>
                              )}
                              {isAdmin && c.status === "suspended" && (
                                <Button
                                  size="sm" variant="ghost"
                                  className="h-7 w-7 p-0 text-green-600 hover:text-green-700"
                                  title="Reinstate"
                                  onClick={() => reinstateMutation.mutate({ id: c.id })}
                                >
                                  <UserCheck size={13} />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Register Contractor Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <HardHat size={18} />Register New Contractor
            </DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="personal">
            <TabsList className="w-full">
              <TabsTrigger value="personal" className="flex-1">Personal Details</TabsTrigger>
              <TabsTrigger value="company" className="flex-1">Company & Clearance</TabsTrigger>
            </TabsList>
            <TabsContent value="personal" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Full Name <span className="text-destructive">*</span></Label>
                  <Input className="mt-1" placeholder="As on national ID" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
                </div>
                <div>
                  <Label>ID Number <span className="text-destructive">*</span></Label>
                  <Input className="mt-1" placeholder="National ID / Passport" value={form.idNumber} onChange={e => setForm(f => ({ ...f, idNumber: e.target.value }))} />
                </div>
                <div>
                  <Label>Mobile Number</Label>
                  <Input className="mt-1" placeholder="+254 7XX XXX XXX" value={form.mobileNumber} onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <Label>Email Address</Label>
                  <Input className="mt-1" type="email" placeholder="contractor@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
              </div>
            </TabsContent>
            <TabsContent value="company" className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label>Company / Employer <span className="text-destructive">*</span></Label>
                  <Input className="mt-1" placeholder="Company name" value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} />
                </div>
                <div>
                  <Label>Job Title</Label>
                  <Input className="mt-1" placeholder="e.g. Civil Engineer" value={form.jobTitle} onChange={e => setForm(f => ({ ...f, jobTitle: e.target.value }))} />
                </div>
                <div>
                  <Label>Company Phone</Label>
                  <Input className="mt-1" placeholder="+254 20 XXX XXXX" value={form.companyPhone} onChange={e => setForm(f => ({ ...f, companyPhone: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <Label>Company Address</Label>
                  <Input className="mt-1" placeholder="Physical address" value={form.companyAddress} onChange={e => setForm(f => ({ ...f, companyAddress: e.target.value }))} />
                </div>
                <div>
                  <Label>Clearance Level</Label>
                  <Select value={form.clearanceLevel} onValueChange={v => setForm(f => ({ ...f, clearanceLevel: v as ClearanceLevel }))}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unclassified">Unclassified</SelectItem>
                      <SelectItem value="confidential">Confidential</SelectItem>
                      <SelectItem value="secret">Secret</SelectItem>
                      <SelectItem value="top_secret">Top Secret</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label>Notes</Label>
                  <Textarea className="mt-1 resize-none" rows={2} placeholder="Additional notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
            </TabsContent>
          </Tabs>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              disabled={!form.fullName || !form.idNumber || !form.company || createMutation.isPending}
              onClick={() => createMutation.mutate(form)}
            >
              {createMutation.isPending ? "Registering..." : "Register Contractor"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Suspend Dialog */}
      <Dialog open={suspendOpen} onOpenChange={setSuspendOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600">
              <UserX size={18} />Suspend Contractor
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:border-amber-700 dark:text-amber-200">
              Suspending <strong>{selectedContractor?.fullName}</strong> will immediately revoke their access. All active contracts will be suspended.
            </div>
            <div>
              <Label>Reason for Suspension <span className="text-destructive">*</span></Label>
              <Textarea className="mt-1 resize-none" rows={3} placeholder="Provide a clear reason for suspension..." value={suspendReason} onChange={e => setSuspendReason(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspendOpen(false)}>Cancel</Button>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white"
              disabled={suspendReason.trim().length < 5 || suspendMutation.isPending}
              onClick={() => selectedContractor && suspendMutation.mutate({ id: selectedContractor.id, reason: suspendReason.trim() })}
            >
              {suspendMutation.isPending ? "Suspending..." : "Confirm Suspension"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
