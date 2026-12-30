import type { MetadataRoute } from "next";

/** Public pages are open to every crawler. Signed-in areas and the API are not useful in search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/dashboard", "/analytics", "/practice/"] },
    sitemap: "https://www.verbit.online/sitemap.xml",
  };
}
