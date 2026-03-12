
import GatePassButton from "@/components/GatePassButton";
import PhotoCapture from "@/components/PhotoCapture";
import BlacklistAlert from "@/components/BlacklistAlert";
import AdminOverrideDialog from "@/components/AdminOverrideDialog";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { formatDateTime, formatStatus, getStatusBadgeClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useState, useRef, useEffect } from "react";
import { Camera, CheckCircle2, ClipboardList, HardHat, LogIn, LogOut, ShieldCheck, Upload, UserPlus, X } from "lucide-react";
import ContractorCheckIn from "@/components/ContractorCheckIn";

export default function GateControl() {
  const utils = trpc.useUtils();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [newVisitOpen, setNewVisitOpen] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [idImageUrl, setIdImageUrl] = useState("");
  const [visitorPhoto, setVisitorPhoto] = useState<string | undefined>(undefined);
  const [createdVisitId, setCreatedVisitId] = useState<number | null>(null);
  const [createdGatePassCode, setCreatedGatePassCode] = useState<string | null>(null);
  const [overrideDialogOpen, setOverrideDialogOpen] = useState(false);
  const [overrideApproved, setOverrideApproved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [visitorForm, setVisitorForm] = useState({
    fullName: "", idNumber: "", vehicleRegNumber: "", mobileNumber: "", organization: "",
  });
  const [visitForm, setVisitForm] = useState({
    hostName: "", hostServiceNumber: "", hostRank: "", hostUnit: "", purpose: "", notes: "",
  });

  // Blacklist check — triggered when idNumber has at least 4 chars
  const [idCheckQuery, setIdCheckQuery] = useState("");
  const { data: blacklistCheck } = trpc.watchlist.check.useQuery(
    { idNumber: idCheckQuery },
    { enabled: idCheckQuery.length >= 4 }
  );
  const isFlagged = blacklistCheck?.flagged && !overrideApproved;
  const flaggedEntry = blacklistCheck?.entry;

  // Debounce the ID check
  useEffect(() => {
    const timer = setTimeout(() => {
      if (visitorForm.idNumber.length >= 4) {
        setIdCheckQuery(visitorForm.idNumber);
      } else {
        setIdCheckQuery("");
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [visitorForm.idNumber]);

  // Reset override when ID changes
  useEffect(() => {
    setOverrideApproved(false);
  }, [visitorForm.idNumber]);

  const { data: activeVisits = [], refetch: refetchActive } = trpc.visits.active.useQuery(undefined, { refetchInterval: 15000 });
  const { data: pendingPreRegs = [] } = trpc.preRegistrations.pending.useQuery(undefined, { refetchInterval: 30000 });
  const { data: officers = [] } = trpc.users.officers.useQuery();

  const checkInMutation = trpc.visits.checkIn.useMutation({
    onSuccess: () => { toast.success("Visitor checked in successfully."); refetchActive(); utils.visits.stats.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  const checkOutMutation = trpc.visits.checkOut.useMutation({
    onSuccess: () => { toast.success("Visitor checked out."); refetchActive(); utils.visits.stats.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  const createVisitorMutation = trpc.visitors.create.useMutation();
  const createVisitMutation = trpc.visits.create.useMutation({
    onSuccess: async (data) => {
      const visitId = (data as any)?.visitId ?? (data as any)?.id;
      setCreatedGatePassCode(data.gatePassCode ?? null);
      if (visitId) setCreatedVisitId(visitId);
      toast.success(`Gate pass created: ${data.gatePassCode}. You can now download the gate pass.`);
      refetchActive();
      utils.visits.stats.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const ocrMutation = trpc.ocr.scanId.useMutation({
    onSuccess: (data) => {
      if (data.data) {
        setVisitorForm(f => ({
          ...f,
          fullName: data.data.fullName || f.fullName,
          idNumber: data.data.idNumber || f.idNumber,
        }));
        toast.success("ID card scanned. Please verify the extracted data.");
      }
    },
    onError: () => toast.error("OCR scan failed. Please enter details manually."),
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setIdImageUrl(base64);
        await ocrMutation.mutateAsync({ imageUrl: base64 });
        setOcrLoading(false);
      };
      reader.readAsDataURL(file);
    } catch { setOcrLoading(false); }
  };

  const handleNewVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorForm.fullName || !visitorForm.idNumber) { toast.error("Full name and ID number are required."); return; }
    if (isFlagged) {
      toast.error("Entry blocked: This visitor is on the security watchlist. Admin override required.");
      return;
    }
    const visitorResult = await createVisitorMutation.mutateAsync({
      ...visitorForm,
      idCardImageUrl: idImageUrl || undefined,
      photoUrl: visitorPhoto || undefined,
    });
    const visitorId = (visitorResult as any)?.visitor?.id ?? (visitorResult as any)?.id;
    if (!visitorId) { toast.error("Failed to create visitor record."); return; }
    await createVisitMutation.mutateAsync({ visitorId, ...visitForm, vehicleRegNumber: visitorForm.vehicleRegNumber || undefined });
  };

  const handleCloseDialog = () => {
    setNewVisitOpen(false);
    setVisitorForm({ fullName: "", idNumber: "", vehicleRegNumber: "", mobileNumber: "", organization: "" });
    setVisitForm({ hostName: "", hostServiceNumber: "", hostRank: "", hostUnit: "", purpose: "", notes: "" });
    setIdImageUrl("");
    setVisitorPhoto(undefined);
    setCreatedVisitId(null);
    setCreatedGatePassCode(null);
    setOverrideApproved(false);
    setIdCheckQuery("");
  };

  const handleSelectOfficer = (officerId: string) => {
    const officer = officers.find((o: any) => String(o.id) === officerId);
    if (officer) {
      setVisitForm(f => ({
        ...f,
        hostName: (officer as any).name ?? "",
        hostServiceNumber: (officer as any).serviceNumber ?? "",
        hostRank: (officer as any).rank ?? "",
        hostUnit: (officer as any).unit ?? "",
      }));
    }
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2"><ShieldCheck size={22} className="text-primary" />Gate Control</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Manage visitor check-in and check-out at the main gate</p>
          </div>
          <Button onClick={() => setNewVisitOpen(true)} className="flex items-center gap-2">
            <UserPlus size={16} />New Visitor Check-In
          </Button>
        </div>

        <Tabs defaultValue="active">
          <TabsList className="bg-muted">
            <TabsTrigger value="active">Active Visitors ({activeVisits.length})</TabsTrigger>
            <TabsTrigger value="prereg">Pre-Registered ({pendingPreRegs.length})</TabsTrigger>
            <TabsTrigger value="contractors" className="flex items-center gap-1.5">
              <HardHat size={14} />Contractors
            </TabsTrigger>
          </TabsList>

          {/* Active Visitors */}
          <TabsContent value="active" className="mt-4">
            <Card className="border-border shadow-sm">
              <CardContent className="p-0">
                {activeVisits.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    <CheckCircle2 size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No visitors currently on-site</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {["Photo", "Visitor Name", "ID Number", "Mobile", "Vehicle Reg", "Host Officer", "Service No.", "Rank", "Time In", "Status", "Actions"].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {activeVisits.map((row: any) => (
                          <tr key={row.visit.id} className={`hover:bg-muted/20 transition-colors ${row.visitor?.flagged ? "bg-red-50 dark:bg-red-950/20" : ""}`}>
                            <td className="px-4 py-3">
                              {row.visitor?.photoUrl ? (
                                <img src={row.visitor.photoUrl} alt={row.visitor.fullName} className="w-9 h-11 object-cover rounded-md border border-border" />
                              ) : (
                                <div className="w-9 h-11 rounded-md border border-dashed border-muted-foreground/30 bg-muted/30 flex items-center justify-center">
                                  <Camera size={12} className="text-muted-foreground/50" />
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium">{row.visitor?.fullName ?? "—"}</span>
                                {row.visitor?.flagged && (
                                  <Badge className="text-xs bg-red-600 text-white px-1.5 py-0.5">FLAGGED</Badge>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visitor?.idNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visitor?.mobileNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visit.vehicleRegNumber ?? "—"}</td>
                            <td className="px-4 py-3 font-medium">{row.visit.hostName ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visit.hostServiceNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{row.visit.hostRank ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground whitespace-nowrap text-xs">{formatDateTime(row.visit.timeIn)}</td>
                            <td className="px-4 py-3">
                              <Badge className={`text-xs ${getStatusBadgeClass(row.visit.status)}`}>{formatStatus(row.visit.status)}</Badge>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1.5 flex-wrap">
                                {row.visit.status === "pre_registered" && (
                                  <Button size="sm" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700"
                                    onClick={() => checkInMutation.mutate({ visitId: row.visit.id })}>
                                    <LogIn size={12} className="mr-1" />Check In
                                  </Button>
                                )}
                                {row.visit.status === "checked_in" && (
                                  <Button size="sm" variant="outline" className="h-7 text-xs"
                                    onClick={() => checkOutMutation.mutate({ visitId: row.visit.id })}>
                                    <LogOut size={12} className="mr-1" />Check Out
                                  </Button>
                                )}
                                <GatePassButton
                                  visitId={row.visit.id}
                                  gatePassCode={row.visit.gatePassCode}
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs"
                                  label="Pass"
                                />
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
          </TabsContent>

          {/* Pre-Registered */}
          <TabsContent value="prereg" className="mt-4">
            <Card className="border-border shadow-sm">
              <CardContent className="p-0">
                {pendingPreRegs.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    <ClipboardList size={32} className="mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No pre-registered visitors pending</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {["Visitor", "ID Number", "Mobile", "Vehicle", "Host Officer", "Expected Date/Time", "Purpose", "Status"].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {pendingPreRegs.map((pr: any) => (
                          <tr key={pr.id} className="hover:bg-muted/20 transition-colors">
                            <td className="px-4 py-3">
                              <p className="font-medium">{pr.visitorName}</p>
                              <p className="text-xs text-muted-foreground">{pr.visitorOrganization ?? ""}</p>
                            </td>
                            <td className="px-4 py-3 text-muted-foreground">{pr.visitorIdNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{pr.visitorMobile ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{pr.vehicleRegNumber ?? "—"}</td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-xs">{pr.officerRank ? `${pr.officerRank} ` : ""}{pr.officerName}</p>
                              <p className="text-xs text-muted-foreground">{pr.officerServiceNumber ?? ""}</p>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <p className="text-sm">{new Date(pr.expectedDate).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}</p>
                              {pr.expectedTimeFrom && <p className="text-xs text-muted-foreground">{pr.expectedTimeFrom}{pr.expectedTimeTo ? ` - ${pr.expectedTimeTo}` : ""}</p>}
                            </td>
                            <td className="px-4 py-3 max-w-[160px]">
                              <p className="truncate text-muted-foreground text-xs">{pr.purpose ?? "—"}</p>
                            </td>
                            <td className="px-4 py-3">
                              <Badge className={`text-xs ${getStatusBadgeClass(pr.status)}`}>{formatStatus(pr.status)}</Badge>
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

          {/* Contractor Access Tab */}
          <TabsContent value="contractors" className="mt-4">
            <ContractorCheckIn />
          </TabsContent>
        </Tabs>

        {/* New Visitor Dialog */}
        <Dialog open={newVisitOpen} onOpenChange={handleCloseDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><UserPlus size={18} />New Visitor Check-In</DialogTitle>
            </DialogHeader>

            {/* Post-creation: show gate pass download */}
            {createdVisitId && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-4 dark:bg-emerald-950 dark:border-emerald-700">
                <div>
                  <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">✓ Gate Pass Created: {createdGatePassCode}</p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">Visitor registered successfully. Download the gate pass to print for the visitor.</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <GatePassButton visitId={createdVisitId} gatePassCode={createdGatePassCode} variant="default" label="Download Gate Pass" className="bg-emerald-700 hover:bg-emerald-800 text-white border-0" />
                  <Button variant="outline" size="sm" onClick={handleCloseDialog}>Close</Button>
                </div>
              </div>
            )}

            {!createdVisitId && (
              <form onSubmit={handleNewVisitSubmit} className="space-y-5 mt-2">
                {/* Photo Capture Section */}
                <div className="p-4 rounded-xl bg-muted/40 border border-border">
                  <PhotoCapture value={visitorPhoto} onChange={setVisitorPhoto} label="VISITOR PHOTO (FOR GATE PASS)" />
                </div>

                {/* OCR Section */}
                <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                  <p className="text-xs font-military text-primary mb-3 tracking-wider">ID CARD SCAN (OCR)</p>
                  <div className="flex items-center gap-4">
                    {idImageUrl ? (
                      <div className="relative">
                        <img src={idImageUrl} alt="ID Card" className="w-32 h-20 object-cover rounded-lg border border-border" />
                        <button type="button" onClick={() => setIdImageUrl("")} className="absolute -top-2 -right-2 w-5 h-5 bg-destructive text-white rounded-full flex items-center justify-center">
                          <X size={10} />
                        </button>
                      </div>
                    ) : (
                      <div className="w-32 h-20 rounded-lg border-2 border-dashed border-primary/30 flex items-center justify-center bg-muted/30">
                        <Camera size={20} className="text-muted-foreground" />
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-medium">Scan ID Card</p>
                      <p className="text-xs text-muted-foreground mb-2">Upload an ID card image to auto-extract visitor details</p>
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                      <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={ocrLoading || ocrMutation.isPending}>
                        <Upload size={14} className="mr-2" />
                        {ocrLoading || ocrMutation.isPending ? "Scanning..." : "Upload ID Card"}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Visitor Info */}
                <div className="p-4 rounded-xl bg-muted/40 border border-border">
                  <p className="text-xs font-military text-muted-foreground mb-3 tracking-wider">VISITOR INFORMATION</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Label htmlFor="fullName">Full Name <span className="text-destructive">*</span></Label>
                      <Input id="fullName" placeholder="Full name as on ID" value={visitorForm.fullName} onChange={e => setVisitorForm(f => ({ ...f, fullName: e.target.value }))} className="mt-1" required />
                    </div>
                    <div>
                      <Label htmlFor="idNumber">ID Number <span className="text-destructive">*</span></Label>
                      <Input
                        id="idNumber"
                        placeholder="National ID / Passport No."
                        value={visitorForm.idNumber}
                        onChange={e => setVisitorForm(f => ({ ...f, idNumber: e.target.value }))}
                        className={`mt-1 ${isFlagged ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                        required
                      />
                      {visitorForm.idNumber.length >= 4 && !blacklistCheck && (
                        <p className="text-xs text-muted-foreground mt-1">Checking watchlist...</p>
                      )}
                      {blacklistCheck && !blacklistCheck.flagged && (
                        <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                          <CheckCircle2 size={11} /> Not on watchlist
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="mobileNumber">Mobile Number</Label>
                      <Input id="mobileNumber" placeholder="+254 7XX XXX XXX" value={visitorForm.mobileNumber} onChange={e => setVisitorForm(f => ({ ...f, mobileNumber: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="vehicleReg">Vehicle Registration</Label>
                      <Input id="vehicleReg" placeholder="e.g. KAB 123A" value={visitorForm.vehicleRegNumber} onChange={e => setVisitorForm(f => ({ ...f, vehicleRegNumber: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="organization">Organization</Label>
                      <Input id="organization" placeholder="Employer / Organization" value={visitorForm.organization} onChange={e => setVisitorForm(f => ({ ...f, organization: e.target.value }))} className="mt-1" />
                    </div>
                  </div>
                </div>

                {/* ─── BLACKLIST ALERT ─────────────────────────────────────────── */}
                {isFlagged && flaggedEntry && (
                  <BlacklistAlert
                    entry={flaggedEntry as any}
                    isAdmin={isAdmin}
                    onRequestOverride={() => setOverrideDialogOpen(true)}
                  />
                )}
                {overrideApproved && (
                  <div className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:border-amber-600 dark:text-amber-100 flex items-center gap-2">
                    <ShieldCheck size={15} className="text-amber-600 shrink-0" />
                    Admin override approved and logged. Entry permitted with mandatory justification on record.
                  </div>
                )}

                {/* Host Officer Info */}
                <div className="p-4 rounded-xl bg-muted/40 border border-border">
                  <p className="text-xs font-military text-muted-foreground mb-3 tracking-wider">PERSON TO SEE</p>
                  {officers.length > 0 && (
                    <div className="mb-4">
                      <Label>Select Officer (Optional)</Label>
                      <select className="mt-1 w-full border border-input bg-background rounded-md px-3 py-2 text-sm" onChange={e => handleSelectOfficer(e.target.value)} defaultValue="">
                        <option value="">-- Select from registered officers --</option>
                        {officers.map((o: any) => (
                          <option key={o.id} value={String(o.id)}>
                            {o.rank ? `${o.rank} ` : ""}{o.name}{o.serviceNumber ? ` (${o.serviceNumber})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="hostName">Officer Name</Label>
                      <Input id="hostName" placeholder="Full name" value={visitForm.hostName} onChange={e => setVisitForm(f => ({ ...f, hostName: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="hostServiceNumber">Service Number</Label>
                      <Input id="hostServiceNumber" placeholder="e.g. KA12345" value={visitForm.hostServiceNumber} onChange={e => setVisitForm(f => ({ ...f, hostServiceNumber: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="hostRank">Rank</Label>
                      <Input id="hostRank" placeholder="e.g. Major, Colonel" value={visitForm.hostRank} onChange={e => setVisitForm(f => ({ ...f, hostRank: e.target.value }))} className="mt-1" />
                    </div>
                    <div>
                      <Label htmlFor="hostUnit">Unit / Department</Label>
                      <Input id="hostUnit" placeholder="e.g. HQ, Signals" value={visitForm.hostUnit} onChange={e => setVisitForm(f => ({ ...f, hostUnit: e.target.value }))} className="mt-1" />
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="visitPurpose">Purpose of Visit</Label>
                      <Textarea id="visitPurpose" placeholder="Describe the purpose of this visit..." value={visitForm.purpose} onChange={e => setVisitForm(f => ({ ...f, purpose: e.target.value }))} className="mt-1 resize-none" rows={2} />
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 justify-end">
                  <Button type="button" variant="outline" onClick={handleCloseDialog}>Cancel</Button>
                  <Button
                    type="submit"
                    disabled={createVisitorMutation.isPending || createVisitMutation.isPending || (!!isFlagged)}
                    className={isFlagged ? "opacity-50 cursor-not-allowed" : ""}
                  >
                    {createVisitorMutation.isPending || createVisitMutation.isPending ? "Processing..." : "Create Gate Pass & Check In"}
                  </Button>
                </div>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* Admin Override Dialog */}
        {flaggedEntry && (
          <AdminOverrideDialog
            open={overrideDialogOpen}
            onOpenChange={setOverrideDialogOpen}
            blacklistId={flaggedEntry.id}
            visitorName={flaggedEntry.fullName}
            threatLevel={flaggedEntry.threatLevel}
            onOverrideApproved={() => setOverrideApproved(true)}
          />
        )}
      </div>
    </>
  );
}
