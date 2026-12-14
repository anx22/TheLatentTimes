import type { runtimeEnv } from "./runtime-env";

export type Actor = "editor" | "automation";
type Config = ReturnType<typeof runtimeEnv>;

export async function matchesSecret(expected: string | undefined, candidate: string, minimum: number) {
  if (!expected || expected.length < minimum || candidate.length > 512) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(expected), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
  const tag = await crypto.subtle.sign("HMAC", key, encoder.encode(expected));
  return crypto.subtle.verify("HMAC", key, tag, encoder.encode(candidate));
}

export async function authenticate(request: Request, config: Pick<Config, "LATENT_BETA_PASSWORD" | "LATENT_AUTOMATION_TOKEN">): Promise<Actor | null> {
  const credential = request.headers.get("authorization") || "";
  if (credential.length > 700) return null;
  if (credential.startsWith("Basic ")) {
    let decoded: string;
    try {
      decoded = atob(credential.slice(6));
    } catch {
      return null;
    }
    if (decoded.startsWith("editor:") && await matchesSecret(config.LATENT_BETA_PASSWORD, decoded.slice(7), 24)) return "editor";
  }
  if (credential.startsWith("Bearer ") && request.headers.get("x-latent-run") === "edition-v3") {
    const path = new URL(request.url).pathname;
    if ((path === "/api/desk" || path === "/api/art")
        && await matchesSecret(config.LATENT_AUTOMATION_TOKEN, credential.slice(7), 32)) return "automation";
  }
  return null;
}

export function accessDenied(config: Pick<Config, "LATENT_BETA_PASSWORD">) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  if ((config.LATENT_BETA_PASSWORD?.length ?? 0) < 24) {
    return new Response("The newsroom is awaiting configuration.", { status: 503, headers });
  }
  headers.set("WWW-Authenticate", 'Basic realm="The Latent Times Newsroom", charset="UTF-8"');
  return new Response("Newsroom sign-in required.", { status: 401, headers });
}
