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
