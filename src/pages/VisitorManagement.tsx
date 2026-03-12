
import { trpc } from "@/lib/trpc";
import { formatDateTime, formatStatus, getStatusBadgeClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useState } from "react";
import { Search, UserSquare2, Eye, Edit, Trash2, Loader2, AlertTriangle } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";

const emptyForm = {
  id: 0,
  fullName: "",
  idNumber: "",
  mobileNumber: "",
  vehicleRegNumber: "",
  organization: "",
  email: "",
};

export default function VisitorManagement() {
  const { user: currentUser } = useAuth();
  const utils = trpc.useUtils();
  const [searchQuery, setSearchQuery] = useState("");
  const { data: visitors = [], isLoading } = trpc.visitors.list.useQuery({ limit: 200, offset: 0 });
  const { data: searchResults = [], isLoading: searchLoading } = trpc.visitors.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length >= 2 }
  );

  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [deleteReason, setDeleteReason] = useState("");

  const updateMutation = trpc.visitors.update.useMutation({
    onSuccess: () => {
      toast.success("Visitor updated successfully");
      utils.visitors.list.invalidate();
      utils.visitors.search.invalidate();
      setShowEdit(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = trpc.visitors.delete.useMutation({
    onSuccess: () => {
      toast.success("Visitor record removed");
      utils.visitors.list.invalidate();
      utils.visitors.search.invalidate();
      setShowDelete(false);
      setDeleteReason("");
    },
    onError: (e) => toast.error(e.message),
  });

  const handleEditOpen = (v: any) => {
    setForm({
      id: v.id, fullName: v.fullName || "", idNumber: v.idNumber || "",
      mobileNumber: v.mobileNumber || "", vehicleRegNumber: v.vehicleRegNumber || "",
      organization: v.organization || "", email: v.email || "",
    });
    setShowEdit(true);
  };

  const handleEditSubmit = () => {
    if (!form.fullName.trim() || !form.idNumber.trim()) {
      toast.error("Name and ID Number are required."); return;
    }
    updateMutation.mutate(form);
  };

  const handleDeleteSubmit = () => {
    if (!deleteReason.trim()) {
      toast.error("Reason is required for deletion audit."); return;
    }
    deleteMutation.mutate({ id: form.id, reason: deleteReason });
  };

  const displayList = searchQuery.length >= 2 ? searchResults : visitors;
  const isFetching = isLoading || (searchQuery.length >= 2 && searchLoading);

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><UserSquare2 size={22} className="text-primary" />Visitor Management</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Search and manage all visitor records</p>
          </div>
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name, ID number, vehicle, mobile..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <span className="text-sm text-muted-foreground">{displayList.length} records</span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {isFetching ? (
              <div className="py-12 text-center text-muted-foreground flex flex-col items-center">
                <Loader2 size={32} className="mx-auto mb-2 opacity-50 animate-spin" />
                <p className="text-sm">Loading records...</p>
              </div>
            ) : displayList.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <UserSquare2 size={32} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">{searchQuery.length >= 2 ? "No visitors found matching your search" : "No visitor records yet"}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {["Full Name", "ID Number", "Mobile Number", "Vehicle Reg", "Organization", "Registered", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {displayList.map((v: any) => (
                      <tr key={v.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-medium">{v.fullName}</p>
                          {v.flagged && <Badge className="text-xs bg-red-100 text-red-800 mt-0.5">Flagged</Badge>}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{v.idNumber}</td>
                        <td className="px-4 py-3 text-muted-foreground">{v.mobileNumber ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{v.vehicleRegNumber ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{v.organization ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">{formatDateTime(v.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <Button asChild size="sm" variant="ghost" className="h-7 px-2">
                              <Link href={`/visitors/${v.id}`}><Eye size={14} className="mr-1" />View</Link>
                            </Button>
                            {currentUser?.role === "admin" && (
                              <>
                                <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => handleEditOpen(v)}>
                                  <Edit size={14} className="mr-1" />Edit
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7 px-2 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => { setForm({ ...emptyForm, id: v.id }); setShowDelete(true); }}>
                                  <Trash2 size={14} className="mr-1" />Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Edit Dialog ── */}
        <Dialog open={showEdit} onOpenChange={setShowEdit}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Visitor</DialogTitle>
              <DialogDescription>Update visitor details. Changes will be audited.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Full Name *</Label>
                  <Input value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">ID Number *</Label>
                  <Input value={form.idNumber} onChange={e => setForm({ ...form, idNumber: e.target.value })} className="h-9" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Mobile Number</Label>
                  <Input value={form.mobileNumber} onChange={e => setForm({ ...form, mobileNumber: e.target.value })} className="h-9" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Vehicle Registration</Label>
                  <Input value={form.vehicleRegNumber} onChange={e => setForm({ ...form, vehicleRegNumber: e.target.value })} className="h-9" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Organization</Label>
                <Input value={form.organization} onChange={e => setForm({ ...form, organization: e.target.value })} className="h-9" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Email</Label>
                <Input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="h-9" type="email" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEdit(false)} disabled={updateMutation.isPending}>Cancel</Button>
              <Button onClick={handleEditSubmit} disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 size={14} className="mr-1 animate-spin" />}Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Delete Profile Dialog (Audit-compliant soft delete) ── */}
        <Dialog open={showDelete} onOpenChange={setShowDelete}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive"><AlertTriangle size={18} />Remove Visitor Record</DialogTitle>
              <DialogDescription>
                Are you sure you want to remove this visitor? For audit compliance, this will flag the record as deleted and preserve history, but hide it from active views.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Reason for Deletion * <span className="text-muted-foreground">(Required for audit trail)</span></Label>
                <Input
                  autoFocus
                  placeholder="e.g. Duplicate record created in error"
                  value={deleteReason}
                  onChange={e => setDeleteReason(e.target.value)}
                  className="h-9"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDelete(false)} disabled={deleteMutation.isPending}>Cancel</Button>
              <Button variant="destructive" onClick={handleDeleteSubmit} disabled={deleteMutation.isPending}>
                {deleteMutation.isPending && <Loader2 size={14} className="mr-1 animate-spin" />}Confirm Deletion
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </>
  );
}
