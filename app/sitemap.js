import { posts } from "./blog/posts";

const SITE = "https://measure-what-matter.netlify.app";
const pages = ["", "/apps/tag-scanner", "/apps/lead-path", "/apps/cro-xray", "/apps/ai-crawler-gate", "/apps/clean-tracking-plan", "/privacy", "/blog"];

// lastModified is set only for posts, from their publish date. The other pages have no date we can state truthfully, so they get none.
export default function sitemap() {
  const fixed = pages.map((p) => ({ url: `${SITE}${p}`, changeFrequency: "monthly", priority: p ? 0.7 : 1 }));
  const blog = posts.map((p) => ({ url: `${SITE}/blog/${p.slug}`, lastModified: p.publishedAt, changeFrequency: "monthly", priority: 0.7 }));
  return [...fixed, ...blog];
}
