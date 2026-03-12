
import { trpc } from "@/lib/trpc";
import { formatDateTime, getRoleBadgeClass, getRoleLabel } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AdminPendingUsers from "@/components/admin/AdminPendingUsers";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Users, Plus, Loader2, Shield, UserX, UserCheck, Search, ListTodo } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { useState } from "react";
import { motion } from "framer-motion";
import { TableSkeleton } from "@/components/LoadingSpinner";
import ApiErrorState from "@/components/ApiErrorState";

const emptyForm = {
  name: "",
  serviceNumber: "",
  password: "",
  role: "officer" as "admin" | "officer" | "gate_personnel",
  rank: "",
  unit: "",
  phone: "",
  email: "",
};

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const utils = trpc.useUtils();
  const { data: users = [], isLoading, error, refetch } = trpc.users.list.useQuery();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");

  const updateRoleMutation = trpc.users.updateRole.useMutation({
    onSuccess: () => { toast.success("User role updated."); utils.users.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  const createMutation = trpc.users.create.useMutation({
    onSuccess: () => {
      toast.success("User created successfully.");
      utils.users.list.invalidate();
      setShowCreate(false);
      setForm(emptyForm);
    },
    onError: (e) => toast.error(e.message),
  });

  const handleCreate = () => {
    if (!form.name.trim() || !form.serviceNumber.trim() || !form.password.trim()) {
      toast.error("Name, service number, and password are required.");
      return;
    }
    if (form.password.length < 12) {
      toast.error("Password must be at least 12 characters (STIG compliance).");
      return;
    }
    createMutation.mutate({
      name: form.name.trim(),
      serviceNumber: form.serviceNumber.trim(),
      password: form.password,
      role: form.role,
      rank: form.rank.trim() || undefined,
      unit: form.unit.trim() || undefined,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
    });
  };

  const filteredUsers = search.length >= 2
    ? users.filter((u: any) =>
      (u.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (u.serviceNumber ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (u.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
      (u.unit ?? "").toLowerCase().includes(search.toLowerCase())
    )
    : users;

  return (
    <>
      <div className="space-y-6">
        <Tabs defaultValue="active" className="w-full">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2"><Users size={22} className="text-primary" />User Management</h1>
              <p className="text-sm text-muted-foreground mt-0.5">Manage system users, roles, and permissions</p>
            </div>
            <div className="flex items-center gap-3">
              <TabsList>
                <TabsTrigger value="active" className="px-4">Active Users</TabsTrigger>
                {currentUser?.role === "admin" && (
                  <TabsTrigger value="pending" className="px-4 flex items-center gap-1.5">
                    <ListTodo size={14} /> Pending
                  </TabsTrigger>
                )}
              </TabsList>

              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 pl-8 w-48 text-sm"
                />
              </div>
              {currentUser?.role === "admin" && (
                <Dialog open={showCreate} onOpenChange={setShowCreate}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="h-8 text-xs">
                      <Plus size={14} className="mr-1" /> Add User
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2"><Shield size={18} className="text-primary" />Create New User</DialogTitle>
                      <DialogDescription>Add a new military personnel account to the system.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Full Name *</Label>
                          <Input
                            placeholder="e.g. John Mwangi"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            className="h-9"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Service Number *</Label>
                          <Input
                            placeholder="e.g. KA00001"
                            value={form.serviceNumber}
                            onChange={(e) => setForm({ ...form, serviceNumber: e.target.value })}
                            className="h-9"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Password * <span className="text-muted-foreground">(min 12 chars, STIG compliant)</span></Label>
                        <Input
                          type="password"
                          placeholder="Strong password (12+ chars)"
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                          className="h-9"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Role *</Label>
                          <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as any })}>
                            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Administrator</SelectItem>
                              <SelectItem value="officer">Military Officer</SelectItem>
                              <SelectItem value="gate_personnel">Gate Personnel</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Rank</Label>
                          <Input
                            placeholder="e.g. Captain"
                            value={form.rank}
                            onChange={(e) => setForm({ ...form, rank: e.target.value })}
                            className="h-9"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Unit</Label>
                          <Input
                            placeholder="e.g. 1st Battalion"
                            value={form.unit}
                            onChange={(e) => setForm({ ...form, unit: e.target.value })}
                            className="h-9"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Phone</Label>
                          <Input
                            placeholder="e.g. +254700123456"
                            value={form.phone}
                            onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            className="h-9"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Email</Label>
                        <Input
                          type="email"
                          placeholder="e.g. jmwangi@kdf.mil.ke"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          className="h-9"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setShowCreate(false)} disabled={createMutation.isPending}>
                        Cancel
                      </Button>
                      <Button onClick={handleCreate} disabled={createMutation.isPending}>
                        {createMutation.isPending ? (
                          <><Loader2 size={14} className="mr-1 animate-spin" />Creating...</>
                        ) : (
                          <><Plus size={14} className="mr-1" />Create User</>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>

          <TabsContent value="active" className="mt-0">
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{filteredUsers.length} {search ? "Matching" : "Registered"} Users</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <TableSkeleton cols={8} rows={5} />
                ) : error ? (
                  <ApiErrorState error={error} onRetry={() => refetch()} className="m-4" />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border bg-muted/30">
                          {["Name", "Email", "Service No.", "Rank", "Unit", "Role", "Status", "Last Sign In", "Actions"].map(h => (
                            <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground text-xs uppercase tracking-wider whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredUsers.map((u: any, i: number) => (
                          <motion.tr
                            key={u.id}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.03 }}
                            className="hover:bg-muted/20 transition-colors"
                          >
                            <td className="px-4 py-3 font-medium">{u.name ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.email ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{u.serviceNumber ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.rank ?? "—"}</td>
                            <td className="px-4 py-3 text-muted-foreground">{u.unit ?? "—"}</td>
                            <td className="px-4 py-3">
                              <Badge className={`text-xs ${getRoleBadgeClass(u.role)}`}>{getRoleLabel(u.role)}</Badge>
                            </td>
                            <td className="px-4 py-3">
                              {u.active !== false ? (
                                <Badge className="text-xs bg-emerald-100 text-emerald-800"><UserCheck size={10} className="mr-1" />Active</Badge>
                              ) : (
                                <Badge className="text-xs bg-red-100 text-red-800"><UserX size={10} className="mr-1" />Inactive</Badge>
                              )}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">{formatDateTime(u.lastSignedIn)}</td>
                            <td className="px-4 py-3">
                              {u.id !== currentUser?.id ? (
                                <Select defaultValue={u.role} onValueChange={(val) => updateRoleMutation.mutate({ userId: u.id, role: val as any })}>
                                  <SelectTrigger className="h-7 text-xs w-36">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="admin">Administrator</SelectItem>
                                    <SelectItem value="officer">Military Officer</SelectItem>
                                    <SelectItem value="gate_personnel">Gate Personnel</SelectItem>
                                  </SelectContent>
                                </Select>
                              ) : (
                                <span className="text-xs text-muted-foreground italic">You</span>
                              )}
                            </td>
                          </motion.tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pending" className="mt-0">
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Pending Registration Approvals</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <AdminPendingUsers />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs >
      </div >
    </>
  );
}
