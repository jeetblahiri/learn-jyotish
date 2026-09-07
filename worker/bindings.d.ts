// Optional D1 capability retained from the original starter. No database is provisioned.
declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
  }
}
