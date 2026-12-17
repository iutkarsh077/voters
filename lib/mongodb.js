import { MongoClient } from "mongodb";

// Reuse one client across hot reloads (dev) and warm serverless invocations (Vercel).
const g = globalThis;

// Cache a promise, but forget it if it fails so the next request retries
// (e.g. after you fix Atlas Network Access) instead of failing forever.
function once(key, make) {
  if (!g[key]) {
    g[key] = make().catch((e) => {
      g[key] = null;
      throw e;
    });
  }
  return g[key];
}

export async function getVotes() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set");

  const client = await once("_mongoClientPromise", () =>
    new MongoClient(uri, { maxPoolSize: 5 }).connect()
  );
  const col = client.db(process.env.MONGODB_DB || "memevote").collection("votes");

  // One vote per browser cookie AND one vote per device fingerprint.
  // The unique indexes are what really enforce it, even if two requests race.
  await once("_voteIndexes", () =>
    Promise.all([
      col.createIndex({ cid: 1 }, { unique: true }),
      col.createIndex({ fp: 1 }, { unique: true }),
      col.createIndex({ side: 1 }),
      col.createIndex({ ip: 1, createdAt: -1 }),
    ])
  );
  return col;
}

// Uses the { side: 1 } index, so it doesn't read every vote.
export async function getCounts(col) {
  const [L, R] = await Promise.all([
    col.countDocuments({ side: "L" }),
    col.countDocuments({ side: "R" }),
  ]);
  return { L, R };
}
