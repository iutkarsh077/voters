import { NextResponse } from "next/server";
import { getVotes, getCounts } from "@/lib/mongodb";
import { getOrSetDeviceCookie, cleanFingerprint } from "@/lib/device";

export const dynamic = "force-dynamic";

// POST { fp } → { counts, votedFor: "L" | "R" | null }
export async function POST(req) {
  try {
    const { fp } = await req.json().catch(() => ({}));
    const cid = await getOrSetDeviceCookie();
    const col = await getVotes();

    const or = [{ cid }];
    const f = cleanFingerprint(fp);
    if (f) or.push({ fp: f });

    const [mine, counts] = await Promise.all([
      col.findOne({ $or: or }, { projection: { side: 1 } }),
      getCounts(col),
    ]);
    return NextResponse.json({ counts, votedFor: mine?.side ?? null });
  } catch (e) {
    console.error("status failed", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
