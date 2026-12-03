import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export interface BracketStore {
  players: {
    jill: Record<string, string>;
    zara: Record<string, string>;
    leila: Record<string, string>;
    umair: Record<string, string>;
  };
  officialResults: Record<string, string>;
  updatedAt: string;
}

const EMPTY_STORE: BracketStore = {
  players: {
    jill: {},
    zara: {},
    leila: {},
    umair: {},
  },
  officialResults: {},
  updatedAt: new Date().toISOString(),
};

const KV_KEY = "ncaa-vb-2026-family-brackets";
const DATA_FILE = path.join(process.cwd(), ".data", "brackets.json");

let memoryFallback: BracketStore = structuredClone(EMPTY_STORE);

function hasKv(): boolean {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

async function readStore(): Promise<{ store: BracketStore; mode: string }> {
  if (hasKv()) {
    try {
      const res = await fetch(
        `${process.env.KV_REST_API_URL}/get/${KV_KEY}`,
        {
          headers: {
            Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
          },
          cache: "no-store",
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.result) {
          const parsed =
            typeof data.result === "string"
              ? JSON.parse(data.result)
              : data.result;
          return { store: { ...EMPTY_STORE, ...parsed }, mode: "vercel-kv" };
        }
      }
      return { store: structuredClone(EMPTY_STORE), mode: "vercel-kv" };
    } catch {
      // fall through
    }
  }

  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return { store: { ...EMPTY_STORE, ...parsed }, mode: "local-file" };
  } catch {
    return { store: memoryFallback, mode: "memory" };
  }
}

async function writeStore(store: BracketStore): Promise<string> {
  store.updatedAt = new Date().toISOString();

  if (hasKv()) {
    try {
      const res = await fetch(
        `${process.env.KV_REST_API_URL}/set/${KV_KEY}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(store),
        }
      );
      if (res.ok) return "vercel-kv";
    } catch {
      // fall through
    }
  }

  try {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2), "utf-8");
    return "local-file";
  } catch {
    memoryFallback = store;
    return "memory";
  }
}

export async function GET() {
  const { store, mode } = await readStore();
  return NextResponse.json({ ...store, storageMode: mode });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { store } = await readStore();

    if (body.type === "player") {
      const playerId = body.playerId as keyof BracketStore["players"];
      if (!["jill", "zara", "leila", "umair"].includes(playerId)) {
        return NextResponse.json({ error: "Invalid playerId" }, { status: 400 });
      }
      store.players[playerId] = body.picks ?? {};
    } else if (body.type === "official") {
      store.officialResults = body.picks ?? {};
    } else if (body.type === "import-all" && body.store) {
      if (body.store.players) store.players = { ...store.players, ...body.store.players };
      if (body.store.officialResults) store.officialResults = body.store.officialResults;
    } else {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const mode = await writeStore(store);
    return NextResponse.json({ ...store, storageMode: mode });
  } catch {
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}
