---
page: reference
id: content
label: "Content"
order: 5
eyebrow: "05 · content pipeline"
---

## Turn local or external records into consistent build artifacts.


<!-- code-meta: {"title":"build-content.mjs","label":"velodom/content"} -->
```text
import {
  createContentIndex, createContentRssFeed, createContentSearchIndex,
  createContentSeoEntries, createContentSitemap,
  loadContentCollection, loadExternalContentCollection,
  parseMarkdownContent
} from "velodom/content";

const posts = await loadContentCollection({
  root: "src/content", collection: "posts", basePath: "/blog"
});

const rss = createContentRssFeed(posts.entries, {
  title: "VeloDom Notes", siteUrl: "https://example.com"
});
```


`createContentCollection` composes parsing, indexes, SEO, sitemap, and search output. Use the individual pure helpers for custom build pipelines; use `loadExternalContentCollection` to normalize CMS records without shipping credentials or vendor SDKs to the browser.
