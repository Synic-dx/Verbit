import type { MetadataRoute } from "next";

/** Only pages worth landing on from search. No lastModified, since a build date is not an edit date. */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://www.verbit.online";
  return [{ url: `${baseUrl}/` }, { url: `${baseUrl}/about` }];
}
