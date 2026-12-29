import argon2 from "argon2";
import bcrypt from "bcryptjs";

/**
 * Password hashing — Argon2id (OWASP first-choice parameters) for every new
 * hash. Legacy bcrypt hashes (all accounts seeded before this change) are
 * still verifiable and are transparently upgraded to Argon2id on the next
 * successful login (see `needsRehash` in the login route), so no password
 * reset wave is needed. `bcryptjs` is kept only for that legacy verify path.
 */

const ARGON2ID_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 4,
};

export const hashPassword = (plain) => argon2.hash(plain, ARGON2ID_OPTIONS);

export const isArgon2Hash = (hash) =>
  typeof hash === "string" && hash.startsWith("$argon2id$");

/** True for legacy (bcrypt) hashes that should be upgraded on next login. */
export const needsRehash = (hash) => !isArgon2Hash(hash);

export async function verifyPassword(plain, hash) {
  if (!plain || !hash) return false;
  try {
    return isArgon2Hash(hash)
      ? await argon2.verify(hash, plain)
      : await bcrypt.compare(plain, hash);
  } catch {
    return false;
  }
}

/**
 * Precomputed Argon2id hash of a throwaway random password. The login route
 * verifies against this when the account doesn't exist, so "unknown email"
 * takes the same time as "wrong password" (no user-enumeration oracle).
 */
export const DUMMY_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$EsXaEb8vYTmuYW3chhTrtw$XPrDRwzsagDHVF7taCmV7iRTsV+TaF6lQz92BblAByU";
