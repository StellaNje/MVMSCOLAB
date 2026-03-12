import { Button } from "@/components/ui/button";
import { Camera, Upload, X, RefreshCw } from "lucide-react";
import { useRef, useState, useCallback } from "react";

interface PhotoCaptureProps {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  label?: string;
}

export default function PhotoCapture({ value, onChange, label = "Visitor Photo" }: PhotoCaptureProps) {
  const [mode, setMode] = useState<"idle" | "camera">("idle");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startCamera = useCallback(async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 320, height: 240 } });
      setStream(s);
      setMode("camera");
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play();
        }
      }, 100);
    } catch {
      // Camera not available, fall back to file upload
      fileInputRef.current?.click();
    }
  }, []);

  const stopCamera = useCallback(() => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    setMode("idle");
  }, [stream]);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    onChange(dataUrl);
    stopCamera();
  }, [onChange, stopCamera]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const clear = () => {
    onChange(undefined);
    stopCamera();
  };

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{label}</p>

      {mode === "camera" ? (
        <div className="space-y-2">
          <div className="relative w-full max-w-[280px] rounded-xl overflow-hidden border-2 border-primary bg-black">
            <video ref={videoRef} className="w-full h-auto" autoPlay muted playsInline />
          </div>
          <canvas ref={canvasRef} className="hidden" />
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={capturePhoto} className="flex items-center gap-1.5">
              <Camera size={13} />Capture
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={stopCamera} className="flex items-center gap-1.5">
              <X size={13} />Cancel
            </Button>
          </div>
        </div>
      ) : value ? (
        <div className="space-y-2">
          <div className="relative w-24 h-28 rounded-xl overflow-hidden border-2 border-primary shadow-sm">
            <img src={value} alt="Visitor" className="w-full h-full object-cover" />
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={startCamera} className="flex items-center gap-1.5">
              <RefreshCw size={13} />Retake
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={clear} className="flex items-center gap-1.5 text-destructive hover:text-destructive">
              <X size={13} />Remove
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 items-center">
          <div className="w-24 h-28 rounded-xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center bg-muted/20 text-muted-foreground">
            <Camera size={20} className="mb-1 opacity-50" />
            <span className="text-xs">No photo</span>
          </div>
          <div className="flex flex-col gap-2">
            <Button type="button" size="sm" variant="outline" onClick={startCamera} className="flex items-center gap-1.5">
              <Camera size={13} />Use Camera
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => fileInputRef.current?.click()} className="flex items-center gap-1.5">
              <Upload size={13} />Upload Photo
            </Button>
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
        </div>
      )}
    </div>
  );
}
