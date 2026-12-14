export const privateHost = true;

export function runtimeEnv(): Cloudflare.Env {
  return {
    LATENT_DESK_BACKEND: process.env.LATENT_DESK_BACKEND ?? "convex",
    LATENT_CONVEX_SITE_URL: process.env.LATENT_CONVEX_SITE_URL,
    LATENT_DESK_TOKEN: process.env.LATENT_DESK_TOKEN,
    LATENT_BETA_PASSWORD: process.env.LATENT_BETA_PASSWORD,
    LATENT_AUTOMATION_TOKEN: process.env.LATENT_AUTOMATION_TOKEN,
  };
}
