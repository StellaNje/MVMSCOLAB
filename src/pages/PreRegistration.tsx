
import { trpc } from "@/lib/trpc";
import { formatDate, formatStatus, getStatusBadgeClass } from "@/lib/utils";
import { useAuth } from "@/_core/hooks/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useState } from "react";
import { ClipboardList, Plus, X, CheckCircle2, Clock } from "lucide-react";

export default function PreRegistration() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    visitorName: "", visitorIdNumber: "", visitorMobile: "", visitorOrganization: "",
    vehicleRegNumber: "", purpose: "", expectedDate: "", expectedTimeFrom: "", expectedTimeTo: "", notes: "",
  });

  const utils = trpc.useUtils();
  const { data: myList = [] } = trpc.preRegistrations.list.useQuery();
  const { data: officers = [] } = trpc.users.officers.useQuery();

  const createMutation = trpc.preRegistrations.create.useMutation({
    onSuccess: () => {
      toast.success("Visitor pre-registered successfully. Gate personnel have been notified.");
      utils.preRegistrations.list.invalidate();
      utils.preRegistrations.pending.invalidate();
      setOpen(false);
      setForm({ visitorName: "", visitorIdNumber: "", visitorMobile: "", visitorOrganization: "", vehicleRegNumber: "", purpose: "", expectedDate: "", expectedTimeFrom: "", expectedTimeTo: "", notes: "" });
    },
    onError: (e) => toast.error(e.message),
  });

  const cancelMutation = trpc.preRegistrations.cancel.useMutation({
    onSuccess: () => { toast.success("Pre-registration cancelled."); utils.preRegistrations.list.invalidate(); },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.visitorName || !form.expectedDate) { toast.error("Visitor name and expected date are required."); return; }
    createMutation.mutate({ ...form, expectedDate: new Date(form.expectedDate) });
  };

  const statusCounts = {
    pending: myList.filter((p: any) => p.status === "pending").length,
    notified: myList.filter((p: any) => p.status === "notified").length,
    arrived: myList.filter((p: any) => p.status === "arrived").length,
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Pre-Registration</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Register expected visitors and notify gate personnel in advance</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2"><Plus size={16} />Pre-Register Visitor</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><ClipboardList size={18} />Pre-Register Expected Visitor</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-5 mt-2">
                <div className="p-4 rounded-xl bg-muted/40 border border-border">
                  <p className="text-xs font-military text-muted-foreground mb-3 tracking-wider">VISITOR INFORMATION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Label htmlFor="visitorName">Full Name <span className="text-destructive">*</span></Label>
                      <Input id="visitorName" placeholder="e.g. John Doe" value={form.visitorName} onChange={e => setForm(f => ({ ...f, visitorName: e.target.value }))} className="mt-1" required />
                    </div>
                    <div>
                      <Label htmlFor="visitorIdNumber">ID Number</Label>
                      <Input id="visitorIdNumber" placeholder="National ID / Passport" value={form.visitorIdNumber} onChange={e => setForm(f => ({ ...f, visitorIdNumber: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="visitorMobile">Mobile Number</Label>
                      <Input id="visitorMobile" placeholder="+254 7XX XXX XXX" value={form.visitorMobile} onChange={e => setForm(f => ({ ...f, visitorMobile: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="visitorOrganization">Organization / Company</Label>
                      <Input id="visitorOrganization" placeholder="Employer / Organization" value={form.visitorOrganization} onChange={e => setForm(f => ({ ...f, visitorOrganization: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="vehicleRegNumber">Vehicle Registration</Label>
                      <Input id="vehicleRegNumber" placeholder="e.g. KAB 123A" value={form.vehicleRegNumber} onChange={e => setForm(f => ({ ...f, vehicleRegNumber: e.target.value }))} className="mt-1" />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-muted/40 border border-border">
                  <p className="text-xs font-military text-muted-foreground mb-3 tracking-wider">VISIT DETAILS</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="expectedDate">Expected Date <span className="text-destructive">*</span></Label>
                      <Input id="expectedDate" type="date" value={form.expectedDate} onChange={e => setForm(f => ({ ...f, expectedDate: e.target.value }))} className="mt-1" required />
                    </div>
                    <div>
                      <Label htmlFor="expectedTimeFrom">From Time</Label>
                      <Input id="expectedTimeFrom" type="time" value={form.expectedTimeFrom} onChange={e => setForm(f => ({ ...f, expectedTimeFrom: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="expectedTimeTo">To Time</Label>
                      <Input id="expectedTimeTo" type="time" value={form.expectedTimeTo} onChange={e => setForm(f => ({ ...f, expectedTimeTo: e.target.value }))} className="mt-1" />
                    </div>
                    <div className="sm:col-span-3">
                      <Label htmlFor="purpose">Purpose of Visit</Label>
                      <Textarea id="purpose" placeholder="Describe the purpose of this visit..." value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))} className="mt-1 resize-none" rows={2} />
                    </div>
                    <div className="sm:col-span-3">
                      <Label htmlFor="notes">Additional Notes</Label>
                      <Textarea id="notes" placeholder="Any special instructions for gate personnel..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} className="mt-1 resize-none" rows={2} />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Registering..." : "Pre-Register & Notify Gate"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Pending", count: statusCounts.pending, color: "text-amber-600", bg: "bg-amber-50" },
            { label: "Notified", count: statusCounts.notified, color: "text-cyan-600", bg: "bg-cyan-50" },
            { label: "Arrived", count: statusCounts.arrived, color: "text-emerald-600", bg: "bg-emerald-50" },
          ].map(s => (
            <Card key={s.label} className="border-border shadow-sm">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={`p-2 rounded-lg ${s.bg}`}><Clock size={16} className={s.color} /></div>
                <div>
                  <p className="text-2xl font-bold">{s.count}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Pre-registration list */}
        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Pre-Registrations</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {myList.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <ClipboardList size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No pre-registrations yet. Click "Pre-Register Visitor" to start.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {["Visitor", "ID Number", "Mobile", "Vehicle", "Expected Date", "Purpose", "Status", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {myList.map((pr: any) => (
                      <tr key={pr.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-medium">{pr.visitorName}</p>
                          <p className="text-xs text-muted-foreground">{pr.visitorOrganization ?? ""}</p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{pr.visitorIdNumber ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{pr.visitorMobile ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{pr.vehicleRegNumber ?? "—"}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <p className="text-sm">{formatDate(pr.expectedDate)}</p>
                          {pr.expectedTimeFrom && <p className="text-xs text-muted-foreground">{pr.expectedTimeFrom}{pr.expectedTimeTo ? ` - ${pr.expectedTimeTo}` : ""}</p>}
                        </td>
                        <td className="px-4 py-3 max-w-[200px]">
                          <p className="truncate text-muted-foreground">{pr.purpose ?? "—"}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={`text-xs ${getStatusBadgeClass(pr.status)}`}>{formatStatus(pr.status)}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          {(pr.status === "pending" || pr.status === "notified") && (
                            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive h-7 text-xs"
                              onClick={() => cancelMutation.mutate({ id: pr.id })}>
                              <X size={12} className="mr-1" />Cancel
                            </Button>
                          )}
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
