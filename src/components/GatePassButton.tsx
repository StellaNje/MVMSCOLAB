import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FileDown, Loader2 } from "lucide-react";

interface GatePassButtonProps {
  visitId: number;
  gatePassCode?: string | null;
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  label?: string;
}

export default function GatePassButton({
  visitId,
  gatePassCode,
  variant = "outline",
  size = "sm",
  className = "",
  label = "Gate Pass",
}: GatePassButtonProps) {
  const generateMutation = trpc.gatePass.generate.useMutation({
    onSuccess: (data) => {
      // Decode base64 PDF and trigger browser download
      const byteCharacters = atob(data.pdf);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);

      // Open in new tab for in-browser print
      const link = document.createElement("a");
      link.href = url;
      link.download = data.filename;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Also open in new tab for printing
      window.open(url, "_blank");

      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast.success("Gate pass generated. Opening for print/download.");
    },
    onError: (e) => toast.error(`Failed to generate gate pass: ${e.message}`),
  });

  return (
    <Button
      variant={variant}
      size={size}
      className={`flex items-center gap-1.5 ${className}`}
      onClick={() => generateMutation.mutate({ visitId })}
      disabled={generateMutation.isPending}
      title={gatePassCode ? `Download Gate Pass ${gatePassCode}` : "Download Gate Pass"}
    >
      {generateMutation.isPending ? (
        <Loader2 size={13} className="animate-spin" />
      ) : (
        <FileDown size={13} />
      )}
      {label}
    </Button>
  );
}
