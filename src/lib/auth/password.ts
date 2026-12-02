/**
 * Password hashing — Argon2id via hash-wasm (works on Node and edge/Netlify).
 * OWASP baseline: m=19456 KiB, t=2, p=1. PHC-encoded output.
 */
import { argon2id, argon2Verify } from "hash-wasm";

const PARAMS = { parallelism: 1, iterations: 2, memorySize: 19456, hashLength: 32 } as const;

export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return argon2id({ password, salt, ...PARAMS, outputType: "encoded" });
}

export async function verifyPassword(password: string, encodedHash: string): Promise<boolean> {
  try {
    return await argon2Verify({ password, hash: encodedHash });
  } catch {
    return false;
  }
}
