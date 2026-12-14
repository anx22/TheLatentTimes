declare namespace Cloudflare {
  interface Env {
    LATENT_DESK_BACKEND?: string;
    LATENT_BETA_PASSWORD?: string;
    LATENT_AUTOMATION_TOKEN?: string;
    LATENT_CONVEX_SITE_URL?: string;
    LATENT_DESK_TOKEN?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
