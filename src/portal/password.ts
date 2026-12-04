import { randomBytes, scrypt, timingSafeEqual, createHmac } from "node:crypto";

const COST = 131_072;
let active = 0;

async function derive(password: string, salt: Buffer): Promise<Buffer> {
  if (active >= 2) throw new Error("AUTH_BUSY");
  active++;
  try {
    return await new Promise<Buffer>((resolve, reject) => {
      scrypt(
        password,
        salt,
        64,
        { N: COST, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
        (error, key) => {
          if (error) reject(error);
          else resolve(key);
        },
      );
    });
  } finally {
    active--;
  }
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt-v1$${salt.toString("base64url")}$${(await derive(password, salt)).toString("base64url")}`;
}

export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [version, salt, hash] = stored.split("$");
  if (version !== "scrypt-v1" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const actual = await derive(password, Buffer.from(salt, "base64url"));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function csrfToken(session: string, key: Uint8Array): string {
  return createHmac("sha256", key)
    .update(`portal-csrf:${session}`)
    .digest("base64url");
}

export function equalSecret(left: string, right: string): boolean {
  const a = Buffer.from(left),
    b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
