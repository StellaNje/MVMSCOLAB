// ─── Password Hashing (Argon2id — Military Grade) ─────────────────────────────
import argon2 from "argon2";

// OWASP-recommended Argon2id parameters
const ARGON2_OPTIONS: argon2.Options = {
    type: argon2.argon2id,
    memoryCost: 65536,    // 64 MB
    timeCost: 3,           // 3 iterations
    parallelism: 4,        // 4 threads
};

export async function hashPassword(password: string): Promise<string> {
    return argon2.hash(password, ARGON2_OPTIONS);
}

export async function verifyPassword(
    hash: string,
    password: string,
): Promise<boolean> {
    try {
        return await argon2.verify(hash, password, ARGON2_OPTIONS);
    } catch {
        return false;
    }
}
