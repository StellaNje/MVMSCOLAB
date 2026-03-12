import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  HardHat, Search, CheckCircle2, XCircle, AlertTriangle, Clock,
  Building2, Shield, MapPin, RefreshCw, LogIn, LogOut
} from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

type ClearanceLevel = "unclassified" | "confidential" | "secret" | "top_secret";

const clearanceConfig: Record<ClearanceLevel, { label: string; badge: string }> = {
  unclassified: { label: "Unclassified", badge: "bg-slate-100 text-slate-700 border-slate-300" },
  confidential: { label: "Confidential", badge: "bg-blue-100 text-blue-700 border-blue-300" },
  secret: { label: "Secret", badge: "bg-amber-100 text-amber-700 border-amber-300" },
  top_secret: { label: "Top Secret", badge: "bg-red-100 text-red-700 border-red-300" },
};

const ACCESS_ZONES: Record<string, string> = {
  main_gate: "Main Gate", admin_block: "Administration Block",
  technical_area: "Technical Area", workshop: "Workshop / Maintenance",
  accommodation: "Accommodation Block", restricted_zone: "Restricted Zone",
  classified_area: "Classified Area", armoury: "Armoury (Escorted)",
};

function daysUntilExpiry(endDate: Date | string) {
  const end = new Date(endDate);
  const now = new Date();
  return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export default function ContractorCheckIn() {
  const utils = trpc.useUtils();
  const [idNumber, setIdNumber] = useState("");
  const [debouncedId, setDebouncedId] = useState("");
  const [vehicleReg, setVehicleReg] = useState("");
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkOutOpen, setCheckOutOpen] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<any>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedId(idNumber), 500);
    return () => clearTimeout(t);
  }, [idNumber]);

  const { data: lookup, isLoading: lookupLoading } = trpc.contractors.lookupByIdNumber.useQuery(
    { idNumber: debouncedId },
    { enabled: debouncedId.length >= 4 }
  );

  const { data: activeVisits = [], refetch: refetchActive } = trpc.contractorVisits.active.useQuery();

  const checkInMutation = trpc.contractorVisits.checkIn.useMutation({
    onSuccess: (data) => {
      toast.success(`Contractor checked in. Gate Pass: ${data.gatePassCode}`);
      setIdNumber("");
      setVehicleReg("");
      setCheckInOpen(false);
      utils.contractorVisits.active.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const checkOutMutation = trpc.contractorVisits.checkOut.useMutation({
    onSuccess: () => {
      toast.success("Contractor checked out successfully.");
      setCheckOutOpen(false);
      setSelectedVisit(null);
      utils.contractorVisits.active.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const contractor = lookup?.contractor;
  const activeContract = lookup?.activeContract;
  const hasActiveContract = lookup?.found && activeContract;
  const isSuspended = contractor?.status === "suspended" || contractor?.status === "blacklisted";
  const daysLeft = activeContract ? daysUntilExpiry(activeContract.endDate) : 0;
  const isExpiringSoon = daysLeft > 0 && daysLeft <= 7;

  return (
    <div className="space-y-4">
      {/* ID Lookup */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <HardHat size={15} />Contractor Access Check
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-xs">Enter Contractor ID Number</Label>
            <div className="relative mt-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8"
                placeholder="Type ID number to look up contractor..."
                value={idNumber}
                onChange={e => setIdNumber(e.target.value)}
              />
              {lookupLoading && <RefreshCw size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground animate-spin" />}
            </div>
          </div>

          {/* Lookup Result */}
          {debouncedId.length >= 4 && !lookupLoading && lookup && (
            <div>
              {!lookup.found ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                  <HardHat size={20} className="mx-auto mb-1 opacity-30" />
                  No contractor found with ID <strong>{debouncedId}</strong>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Contractor Card */}
                  <div className={`rounded-lg border p-4 ${isSuspended ? "border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-950/30" : hasActiveContract ? "border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-950/30" : "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-bold text-sm">{contractor!.fullName}</p>
                          <Badge variant="outline" className={`text-xs ${clearanceConfig[contractor!.clearanceLevel as ClearanceLevel]?.badge}`}>
                            {clearanceConfig[contractor!.clearanceLevel as ClearanceLevel]?.label}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground">
                          <Building2 size={12} />
                          <span>{contractor!.company} {contractor!.jobTitle ? `— ${contractor!.jobTitle}` : ""}</span>
                        </div>
                      </div>
                      <div className="shrink-0">
                        {isSuspended ? (
                          <div className="flex items-center gap-1.5 text-red-600 text-xs font-semibold">
                            <XCircle size={16} />ACCESS DENIED
                          </div>
                        ) : hasActiveContract ? (
                          <div className="flex items-center gap-1.5 text-green-600 text-xs font-semibold">
                            <CheckCircle2 size={16} />CLEARED
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-amber-600 text-xs font-semibold">
                            <AlertTriangle size={16} />NO CONTRACT
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Suspension Alert */}
                    {isSuspended && (
                      <div className="mt-3 p-2.5 rounded bg-red-100 border border-red-200 dark:bg-red-950 dark:border-red-800">
                        <p className="text-xs font-semibold text-red-700 dark:text-red-400">
                          ⛔ CONTRACTOR ACCESS SUSPENDED
                        </p>
                        {contractor!.suspensionReason && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">Reason: {contractor!.suspensionReason}</p>
                        )}
                        <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">Do not permit entry. Contact Security Officer.</p>
                      </div>
                    )}

                    {/* Active Contract Details */}
                    {hasActiveContract && !isSuspended && (
                      <div className="mt-3 space-y-2">
                        {isExpiringSoon && (
                          <div className="flex items-center gap-1.5 text-amber-600 text-xs font-medium">
                            <AlertTriangle size={12} />Contract expires in {daysLeft} day{daysLeft !== 1 ? "s" : ""}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock size={12} />
                          <span>Access: {activeContract!.allowedTimeFrom} – {activeContract!.allowedTimeTo} ({activeContract!.allowedDays})</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <MapPin size={12} />
                          <span>Zones: </span>
                          <div className="flex flex-wrap gap-1">
                            {(JSON.parse(activeContract!.accessZones || "[]") as string[]).map(z => (
                              <Badge key={z} variant="outline" className="text-xs py-0 h-4">
                                {ACCESS_ZONES[z] ?? z}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        {activeContract!.hostName && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Shield size={12} />
                            <span>Host: {activeContract!.hostRank} {activeContract!.hostName} ({activeContract!.hostUnit})</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* No Active Contract */}
                    {!hasActiveContract && !isSuspended && (
                      <div className="mt-3 p-2.5 rounded bg-amber-100 border border-amber-200 dark:bg-amber-950 dark:border-amber-800">
                        <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                          ⚠ NO ACTIVE CONTRACT
                        </p>
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
                          This contractor does not have a valid active contract. Entry is not permitted without a valid contract.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Check-in Button */}
                  {hasActiveContract && !isSuspended && (
                    <div>
                      <Label className="text-xs">Vehicle Registration (optional)</Label>
                      <Input
                        className="mt-1 mb-2"
                        placeholder="e.g. KDA 123A"
                        value={vehicleReg}
                        onChange={e => setVehicleReg(e.target.value)}
                      />
                      <Button
                        className="w-full"
                        onClick={() => setCheckInOpen(true)}
                      >
                        <LogIn size={15} className="mr-2" />Check In Contractor
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active Contractor Visits */}
      <Card className="border-border shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2">
              <HardHat size={15} />Active Contractors On-Site ({activeVisits.length})
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => refetchActive()}>
              <RefreshCw size={13} />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {activeVisits.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground text-sm">
              No contractors currently on-site
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {["Gate Pass", "Contractor ID", "Time In", "Vehicle", "Actions"].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {activeVisits.map((v: any) => (
                    <tr key={v.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-mono text-xs">{v.gatePassCode}</td>
                      <td className="px-4 py-3 text-xs font-medium">Contractor #{v.contractorId}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {v.timeIn ? new Date(v.timeIn).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">{v.vehicleRegNumber ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs text-red-600 border-red-300 hover:bg-red-50"
                          onClick={() => { setSelectedVisit(v); setCheckOutOpen(true); }}
                        >
                          <LogOut size={12} className="mr-1" />Check Out
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Check-in Confirm Dialog */}
      <Dialog open={checkInOpen} onOpenChange={setCheckInOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle2 size={18} />Confirm Contractor Check-In
            </DialogTitle>
          </DialogHeader>
          <div className="py-2 space-y-2 text-sm">
            <p>Contractor: <strong>{contractor?.fullName}</strong></p>
            <p>Company: <strong>{contractor?.company}</strong></p>
            <p>ID: <strong className="font-mono">{contractor?.idNumber}</strong></p>
            {vehicleReg && <p>Vehicle: <strong>{vehicleReg}</strong></p>}
            <p className="text-muted-foreground text-xs mt-2">
              A gate pass code will be generated and the contractor will be logged as on-site.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckInOpen(false)}>Cancel</Button>
            <Button
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={checkInMutation.isPending}
              onClick={() => {
                if (contractor && activeContract) {
                  checkInMutation.mutate({
                    contractorId: contractor.id,
                    contractId: activeContract.id,
                    vehicleRegNumber: vehicleReg || undefined,
                  });
                }
              }}
            >
              {checkInMutation.isPending ? "Checking In..." : "Confirm Check-In"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Check-out Confirm Dialog */}
      <Dialog open={checkOutOpen} onOpenChange={setCheckOutOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <LogOut size={18} />Confirm Contractor Check-Out
            </DialogTitle>
          </DialogHeader>
          <div className="py-2 space-y-2 text-sm">
            <p>Gate Pass: <strong className="font-mono">{selectedVisit?.gatePassCode}</strong></p>
            <p className="text-muted-foreground text-xs">
              This will log the contractor as departed and record the time out.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckOutOpen(false)}>Cancel</Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={checkOutMutation.isPending}
              onClick={() => selectedVisit && checkOutMutation.mutate({ visitId: selectedVisit.id })}
            >
              {checkOutMutation.isPending ? "Checking Out..." : "Confirm Check-Out"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
