import type { MetadataRoute } from "next";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://tenselab.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/detective`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/builder`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/vocabulary`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/guide`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/progress`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${siteUrl}/login`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
