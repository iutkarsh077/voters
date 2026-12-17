import { createHash, randomUUID } from "crypto";
import { cookies, headers } from "next/headers";

const COOKIE = "mv_id";

// httpOnly cookie: page JavaScript can't read or change it, and it is not localStorage.
export async function getOrSetDeviceCookie() {
  const jar = await cookies();
  let cid = jar.get(COOKIE)?.value;
  if (!cid || !/^[0-9a-f-]{36}$/.test(cid)) {
    cid = randomUUID();
    jar.set(COOKIE, cid, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365 * 2,
    });
  }
  return cid;
}

// Fingerprint the browser sends: a sha-256 hex string. Anything else is rejected.
export function cleanFingerprint(fp) {
  return typeof fp === "string" && /^[a-f0-9]{64}$/.test(fp) ? fp : null;
}

// Stored only as a salted hash. Used for a generous hourly cap per network
// (see MAX_VOTES_PER_IP_PER_HOUR), not as a one-vote rule, because many
// phones on Indian mobile networks share one public IP.
export async function ipHash() {
  const h = await headers();
  // x-real-ip is set by Vercel and can't be faked by the visitor.
  const ip =
    h.get("x-real-ip")?.trim() ||
    (h.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  return createHash("sha256").update((process.env.VOTE_SALT) + ip).digest("hex");
}
