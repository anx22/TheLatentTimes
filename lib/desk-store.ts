export type DeskRow = { id: string; rev: number; data: string; updated: string };
export type DeskBatch = {
  updates: DeskRow[];
  inserts: DeskRow[];
  settingsRevision?: number;
};

export interface DeskStore {
  current(): Promise<DeskRow[]>;
  issues(): Promise<{ id: string; updated: string }[]>;
  get(id: string): Promise<DeskRow | null>;
  commit(batch: DeskBatch): Promise<void>;
}

export const revisionConflict = "Revision changed. Reload the file.";

export function d1DeskStore(db: D1Database): DeskStore {
  const failStale = () => db.prepare(
    "INSERT INTO desk(id,rev,data,updated) SELECT NULL,NULL,NULL,NULL WHERE changes()=0"
  );
  return {
    async current() {
      const result = await db.prepare(
        "SELECT id,rev,data,updated FROM desk WHERE id NOT LIKE 'v3:%' ORDER BY updated DESC"
      ).all<DeskRow>();
      return result.results;
    },
    async issues() {
      return (await db.prepare(
        "SELECT id,updated FROM desk WHERE id LIKE 'v3:issue:%' ORDER BY updated DESC LIMIT 100"
      ).all<{ id: string; updated: string }>()).results;
    },
    get: (id) => db.prepare("SELECT id,rev,data,updated FROM desk WHERE id=?").bind(id).first<DeskRow>(),
    async commit({ updates, inserts, settingsRevision }) {
      const statements = updates.flatMap(({ id, rev, data, updated }) => [
        db.prepare(
          "INSERT INTO desk(id,rev,data,updated) SELECT ?,1,?,? WHERE ?=0 OR EXISTS(SELECT 1 FROM desk WHERE id=? AND rev=?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,rev=desk.rev+1,updated=excluded.updated WHERE desk.rev=?"
        ).bind(id, data, updated, rev, id, rev, rev),
        failStale(),
      ]);
      if (settingsRevision !== undefined) {
        statements.push(db.prepare(
          "INSERT INTO desk(id,rev,data,updated) SELECT NULL,NULL,NULL,NULL WHERE COALESCE((SELECT rev FROM desk WHERE id='_settings'),0)<>?"
        ).bind(settingsRevision));
      }
      for (const row of inserts) {
        statements.push(db.prepare("INSERT INTO desk(id,rev,data,updated) VALUES(?,1,?,?)")
          .bind(row.id, row.data, row.updated));
      }
      try {
        await db.batch(statements);
      } catch (error) {
        if (/NOT NULL|UNIQUE/.test(String(error))) throw new Error(revisionConflict);
        throw error;
      }
    },
  };
}

export function convexRequest(origin: string, token: string) {
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash
      || url.pathname !== "/" || !url.hostname.endsWith(".convex.site")) {
    throw new Error("Invalid Convex site origin.");
  }
  return (path: string, options: RequestInit) => {
    const headers = new Headers(options.headers);
    headers.set("authorization", `Bearer ${token}`);
    return fetch(new URL(path, url), {
      ...options, headers, redirect: "error", signal: AbortSignal.timeout(15000),
    });
  };
}

export function convexDeskStore(origin: string, token: string): DeskStore {
  const request = convexRequest(origin, token);
  async function call<T>(operation: string, args?: unknown): Promise<T> {
    const response = await request("/latent-desk", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ operation, args }),
    });
    if (response.status === 409) throw new Error(revisionConflict);
    if (!response.ok) throw new Error("Database write failed.");
    return response.json() as Promise<T>;
  }
  return {
    current: () => call("current"),
    issues: () => call("issues"),
    get: (id) => call("get", { id }),
    async commit(batch) { await call("commit", batch); },
  };
}
