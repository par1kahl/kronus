---
name: seo-article
description: Write an SEO-optimized technical blog post or article. Invoke with topic, target keywords, and optional word count. Auto-invoked when user says "write article", "blog post about", "write content about".
model: sonnet
context: fork
allowed-tools: Read, Write, Glob, Grep, WebSearch
---

# SEO Article Writer

Write an SEO-optimized article about `$ARGUMENTS` (topic + target keywords).

## Structure

1. **Title (H1)** — Include primary keyword, under 60 chars
2. **Meta description** — 150-155 chars, keyword + benefit + CTA
3. **Intro** — Hook with a surprising stat or contrarian take, state what reader will learn
4. **H2/H3 Sections** — Logical flow, keyword-rich headings
5. **Code examples** — Where relevant, with syntax highlighting
6. **Conclusion** — Key takeaways + CTA

## SEO Rules

- 1500-2500 words for long-form
- Keyword density 1-1.5% (natural, no stuffing)
- H2/H3 hierarchy — never skip heading levels
- Short paragraphs (2-3 sentences max)
- Bullet points and numbered lists for scannability
- Internal/external link suggestions (3-5 each)
- Target featured snippets with definition lists, tables, or step-by-step lists

## Output

Full article in markdown + meta title + meta description + slug + keyword list + SEO metrics (word count, keyword density, heading count).
