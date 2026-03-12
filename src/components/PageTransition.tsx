// ─── Page Transition Wrapper (Framer Motion) ─────────────────────────────────
import { motion } from "framer-motion";
import type { ReactNode } from "react";

const pageVariants = {
    initial: {
        opacity: 0,
        y: 12,
        scale: 0.99,
    },
    enter: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
            duration: 0.3,
            ease: [0.25, 0.46, 0.45, 0.94], // ease-out-quad
            staggerChildren: 0.05,
        },
    },
    exit: {
        opacity: 0,
        y: -8,
        scale: 0.995,
        transition: {
            duration: 0.2,
            ease: [0.55, 0.06, 0.68, 0.19], // ease-in-quad
        },
    },
};

interface PageTransitionProps {
    children: ReactNode;
    className?: string;
}

export default function PageTransition({ children, className }: PageTransitionProps) {
    return (
        <motion.div
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
            className={className}
        >
            {children}
        </motion.div>
    );
}

// ─── Staggered children animation ─────────────────────────────────────────────
export const staggerItem = {
    initial: { opacity: 0, y: 8 },
    enter: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.25, ease: "easeOut" },
    },
};

export function StaggerItem({ children, className }: PageTransitionProps) {
    return (
        <motion.div variants={staggerItem} className={className}>
            {children}
        </motion.div>
    );
}
