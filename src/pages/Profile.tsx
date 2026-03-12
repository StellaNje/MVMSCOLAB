
import { trpc } from "@/lib/trpc";
import { getRoleLabel, getRoleBadgeClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/_core/hooks/useAuth";
import { toast } from "sonner";
import { useState } from "react";
import { UserSquare2, Shield } from "lucide-react";

export default function Profile() {
  const { user } = useAuth();
  const utils = trpc.useUtils();
  const [form, setForm] = useState({
    serviceNumber: (user as any)?.serviceNumber ?? "",
    rank: (user as any)?.rank ?? "",
    unit: (user as any)?.unit ?? "",
    phone: (user as any)?.phone ?? "",
  });

  const updateMutation = trpc.users.updateProfile.useMutation({
    onSuccess: () => { toast.success("Profile updated successfully."); utils.auth.me.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  return (
    <>
      <div className="space-y-6 max-w-2xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><UserSquare2 size={22} className="text-primary" />Profile & Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage your personal and military profile information</p>
        </div>

        <Card className="border-border shadow-sm">
          <CardHeader><CardTitle className="text-base">Account Information</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Name</span>
              <span className="text-sm font-medium">{user?.name ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Email</span>
              <span className="text-sm font-medium">{user?.email ?? "—"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Role</span>
              <Badge className={`text-xs ${getRoleBadgeClass(user?.role ?? "")}`}>{getRoleLabel(user?.role ?? "")}</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-sm">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Shield size={16} />Military Profile</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={(e) => { e.preventDefault(); updateMutation.mutate(form); }} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="serviceNumber">Service Number</Label>
                  <Input id="serviceNumber" placeholder="e.g. KA12345" value={form.serviceNumber} onChange={e => setForm(f => ({ ...f, serviceNumber: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="rank">Rank</Label>
                  <Input id="rank" placeholder="e.g. Major, Colonel" value={form.rank} onChange={e => setForm(f => ({ ...f, rank: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="unit">Unit / Department</Label>
                  <Input id="unit" placeholder="e.g. HQ, Signals" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} className="mt-1" />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" placeholder="+254 7XX XXX XXX" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="mt-1" />
                </div>
              </div>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? "Saving..." : "Save Profile"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
