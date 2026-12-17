import { NextResponse } from "next/server";
import { getVotes, getCounts } from "@/lib/mongodb";
import { getOrSetDeviceCookie, cleanFingerprint, ipHash } from "@/lib/device";

export const dynamic = "force-dynamic";

// POST { side: "L" | "R", fp } → 200 { counts, votedFor } | 409 already voted
export async function POST(req) {
  try {
    const { side, fp } = await req.json().catch(() => ({}));
    if (side !== "L" && side !== "R") {
      return NextResponse.json({ error: "Bad side" }, { status: 400 });
    }
    const f = cleanFingerprint(fp);
    if (!f) return NextResponse.json({ error: "Missing device id" }, { status: 400 });

    const cid = await getOrSetDeviceCookie();
    const col = await getVotes();

    const existing = await col.findOne({ $or: [{ cid }, { fp: f }] }, { projection: { side: 1 } });
    if (existing) {
      return NextResponse.json(
        { error: "already_voted", votedFor: existing.side, counts: await getCounts(col) },
        { status: 409 }
      );
    }

    // Stops scripts that fake a new fingerprint on every request.
    const ip = await ipHash();
    const cap = Number(process.env.MAX_VOTES_PER_IP_PER_HOUR) || 30;
    const recent = await col.countDocuments({ ip, createdAt: { $gte: new Date(Date.now() - 3600_000) } });
    if (recent >= cap) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }

    try {
      await col.insertOne({
        side,
        cid,
        fp: f,
        ip,
        ua: (req.headers.get("user-agent") || "").slice(0, 300),
        createdAt: new Date(),
      });
    } catch (e) {
      // Unique index hit: two taps raced, or another tab voted at the same moment.
      if (e?.code === 11000) {
        const again = await col.findOne({ $or: [{ cid }, { fp: f }] }, { projection: { side: 1 } });
        return NextResponse.json(
          { error: "already_voted", votedFor: again?.side ?? null, counts: await getCounts(col) },
          { status: 409 }
        );
      }
      throw e;
    }

    return NextResponse.json({ counts: await getCounts(col), votedFor: side });
  } catch (e) {
    console.error("vote failed", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
