import { trpc } from "@/lib/trpc";
import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { CheckCircle2, ChevronDown, Loader2, Search, Shield, User } from "lucide-react";

const KDF_LOGO = "https://d2xsxph8kpxj0f.cloudfront.net/310519663040608424/D9HyU32rbzwGnoTxapoVoq/KDF_71e1d833.png";

const schema = z.object({
  visitorName: z.string().min(2, "Full name is required"),
  visitorIdNumber: z.string().min(1, "ID number is required"),
  visitorMobile: z.string().min(6, "Mobile number is required"),
  visitorOrganization: z.string().optional(),
  vehicleRegNumber: z.string().optional(),
  purpose: z.string().min(3, "Purpose of visit is required"),
  expectedDate: z.string().min(1, "Expected date is required"),
  expectedTimeFrom: z.string().optional(),
  expectedTimeTo: z.string().optional(),
  officerId: z.number().min(1, "Please select the officer you are visiting"),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function QrRegister() {
  const [submitted, setSubmitted] = useState(false);
  const [officerSearch, setOfficerSearch] = useState("");
  const [selectedOfficer, setSelectedOfficer] = useState<{ id: number; name: string; rank: string; serviceNumber: string; unit: string } | null>(null);
  const [officerOpen, setOfficerOpen] = useState(false);

  const { data: officers = [], isLoading: officersLoading } = trpc.qrRegister.officers.useQuery();

  const filteredOfficers = useMemo(() => {
    if (!officerSearch.trim()) return officers;
    const q = officerSearch.toLowerCase();
    return officers.filter((o: any) =>
      o.name.toLowerCase().includes(q) ||
      o.rank.toLowerCase().includes(q) ||
      o.serviceNumber.toLowerCase().includes(q) ||
      o.unit.toLowerCase().includes(q)
    );
  }, [officers, officerSearch]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      expectedDate: new Date().toISOString().split("T")[0],
    },
  });

  const submitMutation = trpc.qrRegister.submit.useMutation({
    onSuccess: () => setSubmitted(true),
  });

  function onSubmit(data: FormData) {
    submitMutation.mutate(data);
  }

  function selectOfficer(o: any) {
    setSelectedOfficer(o);
    setValue("officerId", o.id, { shouldValidate: true });
    setOfficerOpen(false);
    setOfficerSearch("");
  }

  // ── Success screen ──
  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12"
           style={{ background: "linear-gradient(160deg, #0f1f4b 0%, #1a3a6b 50%, #0f1f4b 100%)" }}>
        {/* KDF flag stripes */}
        <div className="fixed top-0 left-0 right-0 h-2 flex z-50">
          <div className="flex-1" style={{ background: "#c0392b" }} />
          <div className="flex-1" style={{ background: "#87ceeb" }} />
          <div className="flex-1" style={{ background: "#1a2744" }} />
        </div>
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center">
          <div className="w-20 h-20 rounded-full bg-emerald-50 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={44} className="text-emerald-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Registration Successful!</h2>
          <p className="text-gray-600 text-sm mb-4">
            Your visitor has been pre-registered. Gate personnel have been notified and will be expecting your visitor.
          </p>
          {selectedOfficer && (
            <div className="bg-gray-50 rounded-xl p-3 text-left text-sm mb-5">
              <p className="text-xs text-gray-500 uppercase tracking-wider font-medium mb-1">Registered For</p>
              <p className="font-semibold text-gray-800">
                {selectedOfficer.rank ? `${selectedOfficer.rank} ` : ""}{selectedOfficer.name}
              </p>
              {selectedOfficer.serviceNumber && (
                <p className="text-gray-500 text-xs">Svc No: {selectedOfficer.serviceNumber}</p>
              )}
            </div>
          )}
          <p className="text-xs text-gray-400">Please present your ID at the gate upon arrival.</p>
          <button
            onClick={() => { setSubmitted(false); setSelectedOfficer(null); }}
            className="mt-5 text-sm font-medium underline"
            style={{ color: "#1a2744" }}
          >
            Register another visitor
          </button>
        </div>
      </div>
    );
  }

  // ── Registration form ──
  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(160deg, #0f1f4b 0%, #1a3a6b 50%, #0f1f4b 100%)" }}>
      {/* KDF flag stripes top */}
      <div className="fixed top-0 left-0 right-0 h-2 flex z-50">
        <div className="flex-1" style={{ background: "#c0392b" }} />
        <div className="flex-1" style={{ background: "#87ceeb" }} />
        <div className="flex-1" style={{ background: "#1a2744" }} />
      </div>

      <div className="pt-8 pb-16 px-4 max-w-lg mx-auto">
        {/* Header */}
        <div className="text-center mb-6 pt-4">
          <div className="w-20 h-20 rounded-full bg-white flex items-center justify-center mx-auto mb-3 shadow-xl"
               style={{ outline: "3px solid #d4a017", outlineOffset: "3px" }}>
            <img src={KDF_LOGO} alt="KDF" className="w-16 h-16 object-contain" />
          </div>
          <p className="text-white/60 text-xs tracking-widest font-medium uppercase mb-0.5">Kenya Defence Forces</p>
          <h1 className="text-white text-xl font-bold">Visitor Pre-Registration</h1>
          <p className="text-white/60 text-xs mt-1">Complete this form to pre-register your visitor at the gate</p>
        </div>

        {/* Form card */}
        <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Section: Visitor Details */}
          <div className="px-5 pt-5 pb-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                   style={{ background: "#c0392b" }}>1</div>
              <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide">Visitor Details</h2>
            </div>

            <div className="space-y-3">
              <div>
                <Label className="text-xs font-medium text-gray-600">Full Name <span className="text-red-500">*</span></Label>
                <Input {...register("visitorName")} placeholder="e.g. John Kamau Mwangi" className="mt-1 h-11 text-sm" />
                {errors.visitorName && <p className="text-red-500 text-xs mt-1">{errors.visitorName.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-medium text-gray-600">ID / Passport No. <span className="text-red-500">*</span></Label>
                  <Input {...register("visitorIdNumber")} placeholder="e.g. 12345678" className="mt-1 h-11 text-sm" />
                  {errors.visitorIdNumber && <p className="text-red-500 text-xs mt-1">{errors.visitorIdNumber.message}</p>}
                </div>
                <div>
                  <Label className="text-xs font-medium text-gray-600">Mobile Number <span className="text-red-500">*</span></Label>
                  <Input {...register("visitorMobile")} placeholder="e.g. 0712345678" className="mt-1 h-11 text-sm" type="tel" />
                  {errors.visitorMobile && <p className="text-red-500 text-xs mt-1">{errors.visitorMobile.message}</p>}
                </div>
              </div>

              <div>
                <Label className="text-xs font-medium text-gray-600">Organization / Company</Label>
                <Input {...register("visitorOrganization")} placeholder="e.g. Ministry of Defence" className="mt-1 h-11 text-sm" />
              </div>

              <div>
                <Label className="text-xs font-medium text-gray-600">Vehicle Registration No.</Label>
                <Input {...register("vehicleRegNumber")} placeholder="e.g. KDA 123A" className="mt-1 h-11 text-sm" />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100" />

          {/* Section: Visit Details */}
          <div className="px-5 py-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                   style={{ background: "#1a2744" }}>2</div>
              <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide">Visit Details</h2>
            </div>

            <div className="space-y-3">
              <div>
                <Label className="text-xs font-medium text-gray-600">Purpose of Visit <span className="text-red-500">*</span></Label>
                <Input {...register("purpose")} placeholder="e.g. Official meeting, Contract review" className="mt-1 h-11 text-sm" />
                {errors.purpose && <p className="text-red-500 text-xs mt-1">{errors.purpose.message}</p>}
              </div>

              <div>
                <Label className="text-xs font-medium text-gray-600">Expected Date <span className="text-red-500">*</span></Label>
                <Input {...register("expectedDate")} type="date" className="mt-1 h-11 text-sm"
                       min={new Date().toISOString().split("T")[0]} />
                {errors.expectedDate && <p className="text-red-500 text-xs mt-1">{errors.expectedDate.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs font-medium text-gray-600">Expected Time (From)</Label>
                  <Input {...register("expectedTimeFrom")} type="time" className="mt-1 h-11 text-sm" />
                </div>
                <div>
                  <Label className="text-xs font-medium text-gray-600">Expected Time (To)</Label>
                  <Input {...register("expectedTimeTo")} type="time" className="mt-1 h-11 text-sm" />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100" />

          {/* Section: Officer to See */}
          <div className="px-5 py-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold"
                   style={{ background: "#d4a017" }}>3</div>
              <h2 className="font-semibold text-gray-800 text-sm uppercase tracking-wide">Officer to See</h2>
            </div>

            {/* Custom searchable officer picker */}
            <div className="relative">
              <Label className="text-xs font-medium text-gray-600">Select Officer <span className="text-red-500">*</span></Label>
              <button
                type="button"
                onClick={() => setOfficerOpen(!officerOpen)}
                className="mt-1 w-full h-11 px-3 text-sm text-left border border-gray-200 rounded-lg flex items-center justify-between bg-white hover:border-gray-400 transition-colors"
              >
                {selectedOfficer ? (
                  <span className="flex items-center gap-2">
                    <User size={14} className="text-gray-400" />
                    <span className="font-medium">
                      {selectedOfficer.rank ? `${selectedOfficer.rank} ` : ""}{selectedOfficer.name}
                      {selectedOfficer.serviceNumber && <span className="text-gray-400 font-normal"> · {selectedOfficer.serviceNumber}</span>}
                    </span>
                  </span>
                ) : (
                  <span className="text-gray-400">Search and select officer...</span>
                )}
                <ChevronDown size={14} className="text-gray-400 flex-shrink-0" />
              </button>

              {officerOpen && (
                <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
                  <div className="p-2 border-b border-gray-100">
                    <div className="relative">
                      <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        autoFocus
                        value={officerSearch}
                        onChange={e => setOfficerSearch(e.target.value)}
                        placeholder="Search by name, rank, service no..."
                        className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg outline-none focus:border-blue-400"
                      />
                    </div>
                  </div>
                  <div className="max-h-52 overflow-y-auto">
                    {officersLoading ? (
                      <div className="py-4 text-center text-sm text-gray-400">
                        <Loader2 size={16} className="animate-spin mx-auto" />
                      </div>
                    ) : filteredOfficers.length === 0 ? (
                      <div className="py-4 text-center text-sm text-gray-400">No officers found</div>
                    ) : (
                      filteredOfficers.map((o: any) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => selectOfficer(o)}
                          className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0"
                        >
                          <p className="text-sm font-medium text-gray-800">
                            {o.rank ? `${o.rank} ` : ""}{o.name}
                          </p>
                          <p className="text-xs text-gray-400">
                            {o.serviceNumber && `Svc: ${o.serviceNumber}`}
                            {o.unit && ` · ${o.unit}`}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            {errors.officerId && <p className="text-red-500 text-xs mt-1">{errors.officerId.message}</p>}

            <div className="mt-3">
              <Label className="text-xs font-medium text-gray-600">Additional Notes</Label>
              <Textarea {...register("notes")} placeholder="Any additional information for the gate officer..." className="mt-1 text-sm resize-none" rows={3} />
            </div>
          </div>

          {/* Submit */}
          <div className="px-5 pb-6">
            {submitMutation.error && (
              <div className="mb-3 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {submitMutation.error.message ?? "Submission failed. Please try again."}
              </div>
            )}
            <Button
              type="submit"
              disabled={submitMutation.isPending}
              className="w-full h-12 text-sm font-semibold text-white rounded-xl"
              style={{ background: "linear-gradient(135deg, #1a2744 0%, #c0392b 100%)" }}
            >
              {submitMutation.isPending ? (
                <span className="flex items-center gap-2"><Loader2 size={16} className="animate-spin" />Submitting...</span>
              ) : (
                <span className="flex items-center gap-2"><Shield size={16} />Submit Pre-Registration</span>
              )}
            </Button>
            <p className="text-center text-xs text-gray-400 mt-3">
              By submitting, you confirm that the visitor details are accurate. Gate personnel will be notified immediately.
            </p>
          </div>
        </form>

        {/* Footer */}
        <p className="text-center text-white/30 text-xs mt-6">
          Kenya Defence Forces &mdash; Visitor Management System &mdash; RESTRICTED
        </p>
      </div>
    </div>
  );
}
