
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowLeft, HardHat, Building2, Phone, Mail, Shield, FileText,
  Plus, Calendar, CheckCircle2, XCircle, Clock, RefreshCw,
  AlertTriangle, UserX, UserCheck, Edit, MapPin
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Link, useParams } from "wouter";

type ClearanceLevel = "unclassified" | "confidential" | "secret" | "top_secret";
type ContractStatus = "pending_approval" | "active" | "expired" | "suspended" | "cancelled";

const ACCESS_ZONES = [
  { id: "main_gate", label: "Main Gate" },
  { id: "admin_block", label: "Administration Block" },
  { id: "technical_area", label: "Technical Area" },
  { id: "workshop", label: "Workshop / Maintenance" },
  { id: "accommodation", label: "Accommodation Block" },
  { id: "restricted_zone", label: "Restricted Zone" },
  { id: "classified_area", label: "Classified Area" },
  { id: "armoury", label: "Armoury (Escorted)" },
];

const clearanceConfig: Record<ClearanceLevel, { label: string; badge: string }> = {
  unclassified: { label: "Unclassified", badge: "bg-slate-100 text-slate-700 border-slate-300" },
  confidential: { label: "Confidential", badge: "bg-blue-100 text-blue-700 border-blue-300" },
  secret: { label: "Secret", badge: "bg-amber-100 text-amber-700 border-amber-300" },
  top_secret: { label: "Top Secret", badge: "bg-red-100 text-red-700 border-red-300" },
};

const contractStatusConfig: Record<ContractStatus, { label: string; badge: string }> = {
  pending_approval: { label: "Pending Approval", badge: "bg-yellow-100 text-yellow-700 border-yellow-300" },
  active: { label: "Active", badge: "bg-green-100 text-green-700 border-green-300" },
  expired: { label: "Expired", badge: "bg-slate-100 text-slate-600 border-slate-300" },
  suspended: { label: "Suspended", badge: "bg-amber-100 text-amber-700 border-amber-300" },
  cancelled: { label: "Cancelled", badge: "bg-red-100 text-red-700 border-red-300" },
};

const emptyContract = {
  contractNumber: "", description: "",
  startDate: "", endDate: "",
  accessZones: [] as string[],
  clearanceRequired: "unclassified" as ClearanceLevel,
  allowedDays: "Mon-Fri", allowedTimeFrom: "08:00", allowedTimeTo: "17:00",
  hostId: undefined as number | undefined,
  hostName: "", hostServiceNumber: "", hostRank: "", hostUnit: "",
  notes: "",
};

function daysUntilExpiry(endDate: Date | string) {
  const end = new Date(endDate);
  const now = new Date();
  return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export default function ContractorDetail() {
  const params = useParams<{ id: string }>();
  const contractorId = parseInt(params.id ?? "0");
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const isAdmin = user?.role === "admin";

  const [newContractOpen, setNewContractOpen] = useState(false);
  const [renewOpen, setRenewOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<any>(null);
  const [newEndDate, setNewEndDate] = useState("");
  const [contractForm, setContractForm] = useState(emptyContract);

  const { data, isLoading, refetch } = trpc.contractors.getById.useQuery(
    { id: contractorId },
    { enabled: contractorId > 0 }
  );

  const { data: officers = [] } = trpc.users.officers.useQuery();

  const createContractMutation = trpc.contracts.create.useMutation({
    onSuccess: () => {
      toast.success("Contract created successfully.");
      setContractForm(emptyContract);
      setNewContractOpen(false);
      utils.contractors.getById.invalidate({ id: contractorId });
    },
    onError: (e) => toast.error(e.message),
  });

  const approveMutation = trpc.contracts.approve.useMutation({
    onSuccess: () => {
      toast.success("Contract approved and activated.");
      utils.contractors.getById.invalidate({ id: contractorId });
    },
    onError: (e) => toast.error(e.message),
  });

  const renewMutation = trpc.contracts.renew.useMutation({
    onSuccess: () => {
      toast.success("Contract renewed successfully.");
      setRenewOpen(false);
      setNewEndDate("");
      utils.contractors.getById.invalidate({ id: contractorId });
    },
    onError: (e) => toast.error(e.message),
  });

  const suspendContractMutation = trpc.contracts.suspend.useMutation({
    onSuccess: () => {
      toast.success("Contract suspended.");
      utils.contractors.getById.invalidate({ id: contractorId });
    },
    onError: (e) => toast.error(e.message),
  });

  if (isLoading) {
    return (
      <>
        <div className="flex items-center justify-center h-64">
          <RefreshCw size={24} className="animate-spin text-muted-foreground" />
        </div>
      </>
    );
  }

  if (!data) {
    return (
      <>
        <div className="text-center py-16 text-muted-foreground">
          <HardHat size={40} className="mx-auto mb-3 opacity-30" />
          <p>Contractor not found.</p>
          <Link href="/contractors"><Button variant="outline" size="sm" className="mt-3">Back to Contractors</Button></Link>
        </div>
      </>
    );
  }

  const { contractor, contracts, activeContract, visits } = data;
  const clr = clearanceConfig[contractor.clearanceLevel as ClearanceLevel] ?? clearanceConfig.unclassified;

  const toggleZone = (zoneId: string) => {
    setContractForm(f => ({
      ...f,
      accessZones: f.accessZones.includes(zoneId)
        ? f.accessZones.filter(z => z !== zoneId)
        : [...f.accessZones, zoneId],
    }));
  };

  return (
    <>
      <div className="space-y-6">
        {/* Back + Header */}
        <div className="flex items-center gap-3">
          <Link href="/contractors">
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft size={15} />Back
            </Button>
          </Link>
          <div className="h-5 w-px bg-border" />
          <h1 className="text-xl font-bold">{contractor.fullName}</h1>
          <Badge variant="outline" className={`text-xs ${clr.badge}`}>{clr.label}</Badge>
          {contractor.status !== "active" && (
            <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700 border-amber-300">
              {contractor.status.charAt(0).toUpperCase() + contractor.status.slice(1)}
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Profile */}
          <div className="space-y-4">
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <HardHat size={15} />Contractor Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <Shield size={14} className="text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">ID:</span>
                  <span className="font-mono font-medium">{contractor.idNumber}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 size={14} className="text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">Company:</span>
                  <span className="font-medium">{contractor.company}</span>
                </div>
                {contractor.jobTitle && (
                  <div className="flex items-center gap-2">
                    <FileText size={14} className="text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">Title:</span>
                    <span>{contractor.jobTitle}</span>
                  </div>
                )}
                {contractor.mobileNumber && (
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-muted-foreground shrink-0" />
                    <span>{contractor.mobileNumber}</span>
                  </div>
                )}
                {contractor.email && (
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="text-muted-foreground shrink-0" />
                    <span className="truncate">{contractor.email}</span>
                  </div>
                )}
                {contractor.companyAddress && (
                  <div className="flex items-start gap-2">
                    <MapPin size={14} className="text-muted-foreground shrink-0 mt-0.5" />
                    <span className="text-muted-foreground text-xs">{contractor.companyAddress}</span>
                  </div>
                )}
                {contractor.notes && (
                  <div className="pt-2 border-t border-border">
                    <p className="text-xs text-muted-foreground">{contractor.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Active Contract Summary */}
            {activeContract ? (
              <Card className="border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/30 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-green-700 dark:text-green-400 flex items-center gap-2">
                    <CheckCircle2 size={15} />Active Contract
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                  {activeContract.contractNumber && (
                    <p className="font-mono text-xs text-muted-foreground">#{activeContract.contractNumber}</p>
                  )}
                  <div className="flex items-center gap-2">
                    <Calendar size={13} className="text-muted-foreground" />
                    <span className="text-xs">
                      {new Date(activeContract.startDate).toLocaleDateString("en-GB")} — {new Date(activeContract.endDate).toLocaleDateString("en-GB")}
                    </span>
                  </div>
                  {(() => {
                    const days = daysUntilExpiry(activeContract.endDate);
                    return days <= 7 ? (
                      <div className="flex items-center gap-1.5 text-amber-600 text-xs font-medium">
                        <AlertTriangle size={13} />
                        Expires in {days} day{days !== 1 ? "s" : ""}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">{days} days remaining</p>
                    );
                  })()}
                  <div className="flex flex-wrap gap-1 pt-1">
                    {JSON.parse(activeContract.accessZones || "[]").map((z: string) => {
                      const zone = ACCESS_ZONES.find(az => az.id === z);
                      return (
                        <Badge key={z} variant="outline" className="text-xs bg-green-100 text-green-700 border-green-300 dark:bg-green-950 dark:text-green-300">
                          {zone?.label ?? z}
                        </Badge>
                      );
                    })}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Hours: {activeContract.allowedTimeFrom} – {activeContract.allowedTimeTo} ({activeContract.allowedDays})
                  </p>
                  {isAdmin && (
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" variant="outline" className="h-7 text-xs flex-1"
                        onClick={() => { setSelectedContract(activeContract); setRenewOpen(true); }}>
                        <RefreshCw size={11} className="mr-1" />Renew
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs flex-1 text-amber-600 border-amber-300"
                        onClick={() => suspendContractMutation.mutate({ id: activeContract.id, reason: "Suspended by admin" })}>
                        <XCircle size={11} className="mr-1" />Suspend
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/30 shadow-sm">
                <CardContent className="p-4 text-center">
                  <AlertTriangle size={24} className="mx-auto mb-2 text-amber-500" />
                  <p className="text-sm text-amber-700 dark:text-amber-400 font-medium">No Active Contract</p>
                  <p className="text-xs text-muted-foreground mt-1">This contractor cannot access the facility.</p>
                  {(isAdmin || user?.role === "officer") && (
                    <Button size="sm" variant="outline" className="mt-3 h-7 text-xs" onClick={() => setNewContractOpen(true)}>
                      <Plus size={11} className="mr-1" />Create Contract
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right: Tabs */}
          <div className="lg:col-span-2">
            <Tabs defaultValue="contracts">
              <TabsList>
                <TabsTrigger value="contracts">Contracts ({contracts.length})</TabsTrigger>
                <TabsTrigger value="visits">Visit History ({visits.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="contracts" className="mt-4">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-sm text-muted-foreground">All contracts for this contractor</p>
                  {(isAdmin || user?.role === "officer") && (
                    <Button size="sm" onClick={() => setNewContractOpen(true)} className="h-8 text-xs">
                      <Plus size={13} className="mr-1" />New Contract
                    </Button>
                  )}
                </div>
                {contracts.length === 0 ? (
                  <div className="py-10 text-center text-muted-foreground border border-dashed border-border rounded-lg">
                    <FileText size={28} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No contracts created yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {contracts.map((c: any) => {
                      const csts = contractStatusConfig[c.status as ContractStatus] ?? contractStatusConfig.pending_approval;
                      const zones = JSON.parse(c.accessZones || "[]") as string[];
                      const days = daysUntilExpiry(c.endDate);
                      return (
                        <Card key={c.id} className="border-border shadow-sm">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {c.contractNumber && (
                                    <span className="font-mono text-xs text-muted-foreground">#{c.contractNumber}</span>
                                  )}
                                  <Badge variant="outline" className={`text-xs ${csts.badge}`}>{csts.label}</Badge>
                                  {c.status === "active" && days <= 7 && days > 0 && (
                                    <Badge variant="outline" className="text-xs bg-amber-100 text-amber-700 border-amber-300">
                                      <AlertTriangle size={10} className="mr-1" />Expiring in {days}d
                                    </Badge>
                                  )}
                                </div>
                                {c.description && <p className="text-sm mt-1">{c.description}</p>}
                                <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                                  <Calendar size={12} />
                                  <span>{new Date(c.startDate).toLocaleDateString("en-GB")} — {new Date(c.endDate).toLocaleDateString("en-GB")}</span>
                                  <span className="text-border">|</span>
                                  <Clock size={12} />
                                  <span>{c.allowedTimeFrom} – {c.allowedTimeTo} ({c.allowedDays})</span>
                                </div>
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {zones.map((z: string) => {
                                    const zone = ACCESS_ZONES.find(az => az.id === z);
                                    return (
                                      <Badge key={z} variant="outline" className="text-xs">
                                        {zone?.label ?? z}
                                      </Badge>
                                    );
                                  })}
                                </div>
                                {c.hostName && (
                                  <p className="text-xs text-muted-foreground mt-1.5">
                                    Host: {c.hostRank} {c.hostName} ({c.hostUnit})
                                  </p>
                                )}
                              </div>
                              {isAdmin && c.status === "pending_approval" && (
                                <Button size="sm" className="h-7 text-xs shrink-0"
                                  onClick={() => approveMutation.mutate({ id: c.id })}>
                                  <CheckCircle2 size={12} className="mr-1" />Approve
                                </Button>
                              )}
                              {isAdmin && c.status === "active" && (
                                <Button size="sm" variant="outline" className="h-7 text-xs shrink-0"
                                  onClick={() => { setSelectedContract(c); setRenewOpen(true); }}>
                                  <RefreshCw size={12} className="mr-1" />Renew
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="visits" className="mt-4">
                {visits.length === 0 ? (
                  <div className="py-10 text-center text-muted-foreground border border-dashed border-border rounded-lg">
                    <Clock size={28} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No visits recorded yet</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {["Gate Pass", "Time In", "Time Out", "Duration", "Vehicle", "Processed By", "Status"].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {visits.map((v: any) => {
                          const timeIn = v.timeIn ? new Date(v.timeIn) : null;
                          const timeOut = v.timeOut ? new Date(v.timeOut) : null;
                          const duration = timeIn && timeOut
                            ? Math.round((timeOut.getTime() - timeIn.getTime()) / 60000)
                            : null;
                          return (
                            <tr key={v.id} className="hover:bg-muted/20">
                              <td className="px-4 py-3 font-mono text-xs">{v.gatePassCode}</td>
                              <td className="px-4 py-3 text-xs">{timeIn ? timeIn.toLocaleString("en-GB") : "—"}</td>
                              <td className="px-4 py-3 text-xs">{timeOut ? timeOut.toLocaleString("en-GB") : "—"}</td>
                              <td className="px-4 py-3 text-xs text-muted-foreground">
                                {duration !== null ? `${duration}m` : "On-site"}
                              </td>
                              <td className="px-4 py-3 text-xs">{v.vehicleRegNumber ?? "—"}</td>
                              <td className="px-4 py-3 text-xs text-muted-foreground">{v.processedByName ?? "—"}</td>
                              <td className="px-4 py-3">
                                <Badge variant="outline" className={`text-xs ${v.status === "checked_out" ? "bg-slate-100 text-slate-600" : v.status === "checked_in" ? "bg-green-100 text-green-700 border-green-300" : "bg-red-100 text-red-700 border-red-300"}`}>
                                  {v.status === "checked_in" ? "On-site" : v.status === "checked_out" ? "Checked Out" : "Denied"}
                                </Badge>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>

      {/* New Contract Dialog */}
      <Dialog open={newContractOpen} onOpenChange={setNewContractOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText size={18} />Create New Contract
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Contract Number</Label>
                <Input className="mt-1" placeholder="e.g. CONT-2026-001" value={contractForm.contractNumber} onChange={e => setContractForm(f => ({ ...f, contractNumber: e.target.value }))} />
              </div>
              <div>
                <Label>Clearance Required</Label>
                <Select value={contractForm.clearanceRequired} onValueChange={v => setContractForm(f => ({ ...f, clearanceRequired: v as ClearanceLevel }))}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unclassified">Unclassified</SelectItem>
                    <SelectItem value="confidential">Confidential</SelectItem>
                    <SelectItem value="secret">Secret</SelectItem>
                    <SelectItem value="top_secret">Top Secret</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Start Date <span className="text-destructive">*</span></Label>
                <Input type="date" className="mt-1" value={contractForm.startDate} onChange={e => setContractForm(f => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div>
                <Label>End Date <span className="text-destructive">*</span></Label>
                <Input type="date" className="mt-1" value={contractForm.endDate} onChange={e => setContractForm(f => ({ ...f, endDate: e.target.value }))} />
              </div>
              <div>
                <Label>Allowed Time From</Label>
                <Input type="time" className="mt-1" value={contractForm.allowedTimeFrom} onChange={e => setContractForm(f => ({ ...f, allowedTimeFrom: e.target.value }))} />
              </div>
              <div>
                <Label>Allowed Time To</Label>
                <Input type="time" className="mt-1" value={contractForm.allowedTimeTo} onChange={e => setContractForm(f => ({ ...f, allowedTimeTo: e.target.value }))} />
              </div>
              <div>
                <Label>Allowed Days</Label>
                <Select value={contractForm.allowedDays} onValueChange={v => setContractForm(f => ({ ...f, allowedDays: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Mon-Fri">Mon – Fri (Weekdays)</SelectItem>
                    <SelectItem value="Mon-Sat">Mon – Sat</SelectItem>
                    <SelectItem value="Mon-Sun">Mon – Sun (All Days)</SelectItem>
                    <SelectItem value="Weekends">Weekends Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Host Officer</Label>
                <Select value={contractForm.hostId?.toString() ?? ""} onValueChange={v => {
                  const officer = (officers as any[]).find((o: any) => o.id.toString() === v);
                  setContractForm(f => ({
                    ...f,
                    hostId: officer?.id,
                    hostName: officer?.name ?? "",
                    hostServiceNumber: officer?.serviceNumber ?? "",
                    hostRank: officer?.rank ?? "",
                    hostUnit: officer?.unit ?? "",
                  }));
                }}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select officer" /></SelectTrigger>
                  <SelectContent>
                    {(officers as any[]).map((o: any) => (
                      <SelectItem key={o.id} value={o.id.toString()}>
                        {o.rank} {o.name} — {o.unit}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Contract Description</Label>
                <Textarea className="mt-1 resize-none" rows={2} placeholder="Brief description of work scope..." value={contractForm.description} onChange={e => setContractForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div className="col-span-2">
                <Label className="mb-2 block">Approved Access Zones <span className="text-destructive">*</span></Label>
                <div className="grid grid-cols-2 gap-2">
                  {ACCESS_ZONES.map(zone => (
                    <div key={zone.id} className="flex items-center gap-2 p-2 rounded border border-border hover:bg-muted/30 cursor-pointer"
                      onClick={() => toggleZone(zone.id)}>
                      <Checkbox
                        checked={contractForm.accessZones.includes(zone.id)}
                        onCheckedChange={() => toggleZone(zone.id)}
                      />
                      <span className="text-sm">{zone.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-span-2">
                <Label>Notes</Label>
                <Textarea className="mt-1 resize-none" rows={2} placeholder="Additional notes or conditions..." value={contractForm.notes} onChange={e => setContractForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewContractOpen(false)}>Cancel</Button>
            <Button
              disabled={!contractForm.startDate || !contractForm.endDate || contractForm.accessZones.length === 0 || createContractMutation.isPending}
              onClick={() => createContractMutation.mutate({ ...contractForm, contractorId })}
            >
              {createContractMutation.isPending ? "Creating..." : isAdmin ? "Create & Activate" : "Submit for Approval"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Renew Contract Dialog */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw size={18} />Renew Contract
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Current expiry: <strong>{selectedContract ? new Date(selectedContract.endDate).toLocaleDateString("en-GB") : "—"}</strong>
            </p>
            <div>
              <Label>New End Date <span className="text-destructive">*</span></Label>
              <Input type="date" className="mt-1" value={newEndDate} onChange={e => setNewEndDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenewOpen(false)}>Cancel</Button>
            <Button
              disabled={!newEndDate || renewMutation.isPending}
              onClick={() => selectedContract && renewMutation.mutate({ id: selectedContract.id, newEndDate })}
            >
              {renewMutation.isPending ? "Renewing..." : "Confirm Renewal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
