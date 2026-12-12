declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    PUPPY_RATE_KEY?: string;
    BUCKET?: R2Bucket;
  }
}
