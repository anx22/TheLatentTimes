import { env } from "cloudflare:workers";

export const privateHost = false;
export const runtimeEnv = (): Cloudflare.Env => env;
