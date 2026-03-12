
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertTriangle, Plus, Search, ShieldAlert, ShieldX, Shield, Trash2, Eye, RefreshCw, Edit, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type ThreatLevel = "low" | "medium" | "high" | "critical";

const threatConfig: Record<ThreatLevel, { label: string; badge: string; icon: React.ReactNode }> = {
  critical: { label: "Critical", badge: "bg-red-600 text-white", icon: <ShieldX size={14} /> },
  high: { label: "High", badge: "bg-red-400 text-white", icon: <ShieldAlert size={14} /> },
  medium: { label: "Medium", badge: "bg-amber-500 text-white", icon: <AlertTriangle size={14} /> },
  low: { label: "Low", badge: "bg-yellow-400 text-black", icon: <Shield size={14} /> },
};

const emptyForm = {
  fullName: "",
  idNumber: "",
  mobileNumber: "",
  organization: "",
  threatLevel: "medium" as ThreatLevel,
  reason: "",
  notes: "",
};

export default function Blacklist() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const isAdmin = user?.role === "admin";

  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [form, setForm] = useState({ ...emptyForm, id: 0 });
  const [removalReason, setRemovalReason] = useState("");

  const { data: listData, refetch } = trpc.watchlist.list.useQuery(
    { activeOnly: !showInactive } as any,
    { enabled: isAdmin }
  );
  const entries: any[] = Array.isArray(listData) ? listData : (listData as any)?.entries ?? [];

  const addMutation = trpc.watchlist.add.useMutation({
    onSuccess: () => {
      toast.success("Entry added to watchlist. Gate personnel have been notified.");
      setForm({ ...emptyForm, id: 0 });
      setAddOpen(false);
      utils.watchlist.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMutation = trpc.watchlist.update.useMutation({
    onSuccess: () => {
      toast.success("Watchlist entry updated.");
      setForm({ ...emptyForm, id: 0 });
      setEditOpen(false);
      utils.watchlist.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const removeMutation = trpc.watchlist.remove.useMutation({
    onSuccess: () => {
      toast.success("Entry removed from watchlist.");
      setRemovalReason("");
      setRemoveOpen(false);
      setSelectedEntry(null);
      utils.watchlist.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = entries.filter((e: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      e.fullName?.toLowerCase().includes(q) ||
      e.idNumber?.toLowerCase().includes(q) ||
      e.organization?.toLowerCase().includes(q) ||
      e.reason?.toLowerCase().includes(q)
    );
  });

  if (!isAdmin) {
    return (
      <>
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground gap-3">
          <ShieldX size={40} className="opacity-30" />
          <p className="text-sm">Access restricted to administrators only.</p>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <ShieldX size={22} className="text-destructive" />
              Watchlist Management
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage flagged individuals. Gate personnel are automatically alerted when a listed ID is detected.
            </p>
          </div>
          <Button onClick={() => setAddOpen(true)} className="flex items-center gap-2 bg-destructive hover:bg-destructive/90">
            <Plus size={16} />Add to Watchlist
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(["critical", "high", "medium", "low"] as ThreatLevel[]).map(level => {
            const count = entries.filter((e: any) => e.active && e.threatLevel === level).length;
            const cfg = threatConfig[level];
            return (
              <Card key={level} className="border-border shadow-sm">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${cfg.badge}`}>{cfg.icon}</div>
                  <div>
                    <p className="text-2xl font-bold">{count}</p>
                    <p className="text-xs text-muted-foreground">{cfg.label} Threat</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Table */}
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <CardTitle className="text-base">Watchlist Entries ({filtered.length})</CardTitle>
              <div className="flex items-center gap-2 ml-auto">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, ID, organisation..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="pl-8 h-8 text-sm w-64"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowInactive(!showInactive)}
                  className={showInactive ? "bg-muted" : ""}
                >
                  {showInactive ? "Hide Removed" : "Show All"}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => refetch()}>
                  <RefreshCw size={14} />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {filtered.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <Shield size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No watchlist entries found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {["Threat", "Full Name", "ID Number", "Organisation", "Reason", "Added By", "Date Added", "Overrides", "Status", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filtered.map((entry: any) => {
                      const cfg = threatConfig[entry.threatLevel as ThreatLevel] ?? threatConfig.medium;
                      return (
                        <tr key={entry.id} className={`hover:bg-muted/20 transition-colors ${!entry.active ? "opacity-50" : ""}`}>
                          <td className="px-4 py-3">
                            <Badge className={`text-xs flex items-center gap-1 w-fit ${cfg.badge}`}>
                              {cfg.icon}{cfg.label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 font-semibold">{entry.fullName}</td>
                          <td className="px-4 py-3 font-mono text-sm">{entry.idNumber}</td>
                          <td className="px-4 py-3 text-muted-foreground">{entry.organization ?? "—"}</td>
                          <td className="px-4 py-3 max-w-[200px]">
                            <p className="truncate text-sm">{entry.reason}</p>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">{entry.addedByName ?? "System"}</td>
                          <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                            {new Date(entry.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {entry.overrideCount > 0 ? (
                              <Badge variant="outline" className="text-xs text-amber-600 border-amber-400">{entry.overrideCount}</Badge>
                            ) : (
                              <span className="text-muted-foreground text-xs">0</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <Badge className={entry.active ? "bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300" : "bg-muted text-muted-foreground"}>
                              {entry.active ? "Active" : "Removed"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-1.5">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0"
                                onClick={() => { setSelectedEntry(entry); setViewOpen(true); }}
                              >
                                <Eye size={13} />
                              </Button>
                              {entry.active && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0"
                                    onClick={() => {
                                      setForm({
                                        id: entry.id,
                                        fullName: entry.fullName,
                                        idNumber: entry.idNumber,
                                        mobileNumber: entry.mobileNumber || "",
                                        organization: entry.organization || "",
                                        threatLevel: entry.threatLevel as ThreatLevel,
                                        reason: entry.reason,
                                        notes: entry.notes || "",
                                      });
                                      setEditOpen(true);
                                    }}
                                  >
                                    <Edit size={13} />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                    onClick={() => { setSelectedEntry(entry); setRemoveOpen(true); }}
                                  >
                                    <Trash2 size={13} />
                                  </Button>
                                </>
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

      {/* Add to Watchlist Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <ShieldX size={18} />Add Individual to Watchlist
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800 dark:bg-red-950 dark:border-red-700 dark:text-red-200">
              Adding an individual to the watchlist will immediately alert all gate personnel and block their entry until an admin override is approved.
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Full Name <span className="text-destructive">*</span></Label>
                <Input className="mt-1" placeholder="As on ID document" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
              </div>
              <div>
                <Label>ID Number <span className="text-destructive">*</span></Label>
                <Input className="mt-1" placeholder="National ID / Passport" value={form.idNumber} onChange={e => setForm(f => ({ ...f, idNumber: e.target.value }))} />
              </div>
              <div>
                <Label>Mobile Number</Label>
                <Input className="mt-1" placeholder="+254 7XX XXX XXX" value={form.mobileNumber} onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))} />
              </div>
              <div>
                <Label>Organisation</Label>
                <Input className="mt-1" placeholder="Employer / affiliation" value={form.organization} onChange={e => setForm(f => ({ ...f, organization: e.target.value }))} />
              </div>
              <div>
                <Label>Threat Level <span className="text-destructive">*</span></Label>
                <Select value={form.threatLevel} onValueChange={v => setForm(f => ({ ...f, threatLevel: v as ThreatLevel }))}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Reason for Listing <span className="text-destructive">*</span></Label>
                <Textarea className="mt-1 resize-none" rows={3} placeholder="Detailed reason for adding to watchlist (minimum 5 characters)..." value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
              </div>
              <div className="col-span-2">
                <Label>Intelligence Notes (Optional)</Label>
                <Textarea className="mt-1 resize-none" rows={2} placeholder="Additional notes or intelligence information..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              className="bg-destructive hover:bg-destructive/90 text-white"
              disabled={!form.fullName || !form.idNumber || form.reason.length < 5 || addMutation.isPending}
              onClick={() => addMutation.mutate(form)}
            >
              {addMutation.isPending ? "Adding..." : "Add to Watchlist"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Watchlist Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit size={18} className="text-primary" />Edit Watchlist Entry
            </DialogTitle>
            <DialogDescription>
              Update the details of this watchlist entry. These changes will be audit-logged.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>Full Name <span className="text-destructive">*</span></Label>
                <Input className="mt-1" placeholder="As on ID document" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
              </div>
              <div>
                <Label>ID Number <span className="text-destructive">*</span></Label>
                <Input className="mt-1" placeholder="National ID / Passport" value={form.idNumber} onChange={e => setForm(f => ({ ...f, idNumber: e.target.value }))} />
              </div>
              <div>
                <Label>Mobile Number</Label>
                <Input className="mt-1" placeholder="+254 7XX XXX XXX" value={form.mobileNumber} onChange={e => setForm(f => ({ ...f, mobileNumber: e.target.value }))} />
              </div>
              <div>
                <Label>Organisation</Label>
                <Input className="mt-1" placeholder="Employer / affiliation" value={form.organization} onChange={e => setForm(f => ({ ...f, organization: e.target.value }))} />
              </div>
              <div>
                <Label>Threat Level <span className="text-destructive">*</span></Label>
                <Select value={form.threatLevel} onValueChange={v => setForm(f => ({ ...f, threatLevel: v as ThreatLevel }))}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Reason for Listing <span className="text-destructive">*</span></Label>
                <Textarea className="mt-1 resize-none" rows={3} placeholder="Detailed reason for adding to watchlist (minimum 5 characters)..." value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
              </div>
              <div className="col-span-2">
                <Label>Intelligence Notes (Optional)</Label>
                <Textarea className="mt-1 resize-none" rows={2} placeholder="Additional notes or intelligence information..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button
              className="bg-primary hover:bg-primary/90 text-white"
              disabled={!form.fullName || !form.idNumber || form.reason.length < 5 || updateMutation.isPending}
              onClick={() => updateMutation.mutate(form)}
            >
              {updateMutation.isPending ? <><Loader2 size={14} className="mr-1 animate-spin" />Saving...</> : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove from Watchlist Dialog */}
      <Dialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 size={18} className="text-muted-foreground" />Remove from Watchlist
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              You are removing <strong>{selectedEntry?.fullName}</strong> (ID: {selectedEntry?.idNumber}) from the active watchlist. This action is logged in the audit trail.
            </p>
            <div>
              <Label>Reason for Removal <span className="text-destructive">*</span></Label>
              <Textarea
                className="mt-1 resize-none"
                rows={3}
                placeholder="Explain why this individual is being removed from the watchlist..."
                value={removalReason}
                onChange={e => setRemovalReason(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">{removalReason.length} characters (minimum 5 required)</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemoveOpen(false)}>Cancel</Button>
            <Button
              disabled={removalReason.trim().length < 5 || removeMutation.isPending}
              onClick={() => selectedEntry && removeMutation.mutate({ id: selectedEntry.id, removalReason: removalReason.trim() })}
            >
              {removeMutation.isPending ? "Removing..." : "Confirm Removal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Entry Details Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye size={18} />Watchlist Entry Details
            </DialogTitle>
          </DialogHeader>
          {selectedEntry && (
            <div className="space-y-4 py-2">
              {(() => {
                const cfg = threatConfig[selectedEntry.threatLevel as ThreatLevel] ?? threatConfig.medium;
                return (
                  <div className="flex items-center gap-2">
                    <Badge className={`${cfg.badge} flex items-center gap-1`}>{cfg.icon}{cfg.label} Threat</Badge>
                    <Badge className={selectedEntry.active ? "bg-red-100 text-red-700 border-red-200" : "bg-muted text-muted-foreground"}>
                      {selectedEntry.active ? "Active" : "Removed"}
                    </Badge>
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 gap-3 bg-muted/30 rounded-lg p-4 text-sm">
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Full Name</p><p className="font-semibold">{selectedEntry.fullName}</p></div>
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">ID Number</p><p className="font-mono">{selectedEntry.idNumber}</p></div>
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Mobile</p><p>{selectedEntry.mobileNumber ?? "—"}</p></div>
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Organisation</p><p>{selectedEntry.organization ?? "—"}</p></div>
                <div className="col-span-2"><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Reason</p><p>{selectedEntry.reason}</p></div>
                {selectedEntry.notes && <div className="col-span-2"><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Notes</p><p className="text-muted-foreground">{selectedEntry.notes}</p></div>}
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Added By</p><p>{selectedEntry.addedByName ?? "System"}</p></div>
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Date Added</p><p>{new Date(selectedEntry.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p></div>
                <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Override Count</p><p className={selectedEntry.overrideCount > 0 ? "text-amber-600 font-semibold" : ""}>{selectedEntry.overrideCount}</p></div>
                {!selectedEntry.active && (
                  <>
                    <div><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Removed By</p><p>{selectedEntry.removedByName ?? "—"}</p></div>
                    <div className="col-span-2"><p className="text-xs text-muted-foreground uppercase tracking-wider mb-0.5">Removal Reason</p><p>{selectedEntry.removalReason ?? "—"}</p></div>
                  </>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
