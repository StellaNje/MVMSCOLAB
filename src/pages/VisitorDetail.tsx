
import GatePassButton from "@/components/GatePassButton";
import { trpc } from "@/lib/trpc";
import { formatDateTime, formatStatus, getStatusBadgeClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, UserSquare2 } from "lucide-react";
import { Link, useParams } from "wouter";

export default function VisitorDetail() {
  const params = useParams<{ id: string }>();
  const visitorId = parseInt(params.id ?? "0");
  const { data: visitor } = trpc.visitors.getById.useQuery({ id: visitorId }, { enabled: !!visitorId });
  const { data: visits = [] } = trpc.visitors.getVisitHistory.useQuery({ visitorId }, { enabled: !!visitorId });

  if (!visitor) return (
    <>
      <div className="py-12 text-center text-muted-foreground">
        <UserSquare2 size={32} className="mx-auto mb-2 opacity-30" />
        <p>Visitor not found</p>
        <Button asChild variant="outline" className="mt-4"><Link href="/visitors"><a>Back to Visitors</a></Link></Button>
      </div>
    </>
  );

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm"><Link href="/visitors"><a className="flex items-center gap-1"><ArrowLeft size={14} />Back</a></Link></Button>
          <h1 className="text-2xl font-bold">{visitor.fullName}</h1>
          {visitor.flagged && <Badge className="bg-red-100 text-red-800">Flagged</Badge>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-border shadow-sm">
            <CardHeader><CardTitle className="text-base">Visitor Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {[
                { label: "Full Name", value: visitor.fullName },
                { label: "ID Number", value: visitor.idNumber },
                { label: "Mobile Number", value: visitor.mobileNumber ?? "—" },
                { label: "Vehicle Registration", value: visitor.vehicleRegNumber ?? "—" },
                { label: "Organization", value: visitor.organization ?? "—" },
                { label: "Email", value: visitor.email ?? "—" },
                { label: "Registered", value: formatDateTime(visitor.createdAt) },
              ].map(item => (
                <div key={item.label} className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{item.label}</span>
                  <span className="font-medium text-right max-w-[60%]">{item.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {visitor.idCardImageUrl && (
            <Card className="border-border shadow-sm">
              <CardHeader><CardTitle className="text-base">ID Card Image</CardTitle></CardHeader>
              <CardContent>
                <img src={visitor.idCardImageUrl} alt="ID Card" className="w-full rounded-lg border border-border object-cover max-h-48" />
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader><CardTitle className="text-base">Visit History ({visits.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            {visits.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">No visit history</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      {["Gate Pass", "Host Officer", "Service No.", "Rank", "Purpose", "Time In", "Time Out", "Status", "Actions"].map(h => (
                        <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {visits.map((v: any) => (
                      <tr key={v.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3 font-mono text-xs">{v.gatePassCode ?? "—"}</td>
                        <td className="px-4 py-3 font-medium">{v.hostName ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{v.hostServiceNumber ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{v.hostRank ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground max-w-[160px] truncate">{v.purpose ?? "—"}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(v.timeIn)}</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(v.timeOut)}</td>
                        <td className="px-4 py-3"><Badge className={`text-xs ${getStatusBadgeClass(v.status)}`}>{formatStatus(v.status)}</Badge></td>
                        <td className="px-4 py-3">
                          <GatePassButton visitId={v.id} gatePassCode={v.gatePassCode} size="sm" label="Pass" />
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
