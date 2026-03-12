import { ReactNode } from "react";
import { AnimatePresence } from "framer-motion";

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen flex items-center justify-center military-gradient py-12 px-4">
            {/* 
        By placing the gradient background HERE in the persistent layout wrapper,
        it won't unmount and remount during Framer Motion route transitions.
        This prevents the "camera flash" effect where the background briefly disappears.
      */}
            <AnimatePresence mode="wait">
                {children}
            </AnimatePresence>
        </div>
    );
}
