import { Toaster as SonnerToaster } from "sonner";

function Toaster() {
    return (
        <SonnerToaster
            position="top-right"
            toastOptions={{
                classNames: {
                    toast: "bg-background text-foreground border-border shadow-lg",
                    description: "text-muted-foreground",
                },
            }}
        />
    );
}

export { Toaster };
