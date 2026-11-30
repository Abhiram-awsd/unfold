/** Root domain that serves the app, e.g. "unfold.site" or "localhost:3000". */
export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000").toLowerCase();

const isLocal = ROOT_DOMAIN.startsWith("localhost") || ROOT_DOMAIN.startsWith("127.0.0.1");

/**
 * True when portfolios can't have their own subdomain, so they live at <root>/s/<slug> instead.
 * That's the case on a *.vercel.app address (Vercel won't serve name.project.vercel.app) until a
 * custom domain with a wildcard is connected. NEXT_PUBLIC_PORTFOLIO_PATHS=true forces it anywhere.
 */
export const PATH_LINKS = ROOT_DOMAIN.split(":")[0].endsWith(".vercel.app") || process.env.NEXT_PUBLIC_PORTFOLIO_PATHS === "true";

/** Public address of a portfolio, e.g. https://maya.unfold.site (or https://unfold.vercel.app/s/maya) */
export function portfolioUrl(slug: string): string {
  return `${isLocal ? "http" : "https"}://${portfolioHost(slug)}`;
}

/** Display form without the protocol, e.g. maya.unfold.site (or unfold.vercel.app/s/maya) */
export function portfolioHost(slug: string): string {
  return PATH_LINKS ? `${ROOT_DOMAIN}/s/${slug}` : `${slug}.${ROOT_DOMAIN}`;
}

/** Slugs that would collide with app routes or common infrastructure hostnames. */
export const RESERVED_SLUGS = new Set([
  "www", "app", "api", "admin", "dashboard", "mail", "blog", "help", "docs", "status", "assets", "static",
]);

/** 3–40 characters: lowercase letters, digits and inner hyphens. Mirrors the database check. */
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
}
