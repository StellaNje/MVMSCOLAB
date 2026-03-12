import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface AdminOverrideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  blacklistId: number;
  visitorName: string;
  threatLevel: string;
  visitId?: number;
  onOverrideApproved: () => void;
}

export default function AdminOverrideDialog({
  open,
  onOpenChange,
  blacklistId,
  visitorName,
  threatLevel,
  visitId,
  onOverrideApproved,
}: AdminOverrideDialogProps) {
  const [justification, setJustification] = useState("");

  const overrideMutation = trpc.watchlist.override.useMutation({
    onSuccess: () => {
      toast.success("Override approved and logged in audit trail");
      setJustification("");
      onOverrideApproved();
      onOpenChange(false);
    },
    onError: (err) => {
      toast.error(err.message ?? "Override failed");
    },
  });

  const handleSubmit = () => {
    if (justification.trim().length < 10) {
      toast.error("Justification must be at least 10 characters");
      return;
    }
    overrideMutation.mutate({ blacklistId, visitId, justification: justification.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-600">
            <AlertTriangle size={18} />
            Admin Security Override
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 dark:bg-amber-950 dark:border-amber-700 dark:text-amber-100">
            <p className="font-semibold mb-1">Warning: This action is being recorded</p>
            <p>You are authorising entry for <strong>{visitorName}</strong>, who is listed as a <strong>{threatLevel.toUpperCase()}</strong> threat. This override will be logged in the security audit trail with your name and timestamp.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="justification" className="text-sm font-medium">
              Mandatory Justification <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="justification"
              placeholder="Provide a detailed reason for authorising this entry (minimum 10 characters)..."
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              rows={4}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground">{justification.length} characters (minimum 10 required)</p>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={overrideMutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={justification.trim().length < 10 || overrideMutation.isPending}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            <ShieldCheck size={15} className="mr-1.5" />
            {overrideMutation.isPending ? "Processing..." : "Approve Override"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
