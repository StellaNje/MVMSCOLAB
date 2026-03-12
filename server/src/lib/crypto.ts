import crypto from "crypto";
import { env } from "./env.js";

// Ensure a 32-byte key is used for AES-256
const ENCRYPTION_KEY = process.env.PII_ENCRYPTION_KEY
    ? Buffer.from(process.env.PII_ENCRYPTION_KEY.padEnd(32, '0').slice(0, 32))
    : Buffer.from("MVMS-DEFAULT-DEV-KEY-CHANGE-NOW!".padEnd(32, '0').slice(0, 32));

const FIXED_IV_KEY = process.env.PII_IV_MAP_KEY ?? "MVMS-STATIC-IV-MATERIAL";

/**
 * Deterministic encryption for exact-match lookups (like serviceNumber or email)
 * Uses AES-256-CBC with an IV derived deterministically from the plaintext itself.
 */
export function encryptPII(text: string | null | undefined): string | null {
    if (!text) return text as any;

    // Derive a deterministic IV from the text (using SHA-256 to ensure 16 bytes)
    const iv = crypto.createHash('sha256').update(text + FIXED_IV_KEY).digest().slice(0, 16);
    const cipher = crypto.createCipheriv("aes-256-cbc", ENCRYPTION_KEY, iv);

    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");

    return `${iv.toString("hex")}:${encrypted}`;
}

export function decryptPII(encryptedText: string | null | undefined): string | null {
    if (!encryptedText) return encryptedText as any;
    // If it doesn't contain a colon, it might not be encrypted yet (migration scenario)
    if (!encryptedText.includes(':')) return encryptedText;

    const [ivHex, cipherText] = encryptedText.split(":");
    if (!ivHex || !cipherText) return encryptedText;

    try {
        const iv = Buffer.from(ivHex, "hex");
        const decipher = crypto.createDecipheriv("aes-256-cbc", ENCRYPTION_KEY, iv);

        let decrypted = decipher.update(cipherText, "hex", "utf8");
        decrypted += decipher.final("utf8");

        return decrypted;
    } catch (e) {
        console.error("Decryption failed for:", encryptedText);
        return encryptedText; // Fallback to raw text if decryption fails
    }
}

/**
 * Hash function for one-way deterministic comparisons if needed
 */
export function hashSearchable(text: string): string {
    return crypto.createHmac("sha256", ENCRYPTION_KEY).update(text).digest("hex");
}
