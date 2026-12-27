import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Topic guides for the blog (railway maps, atlases, world maps, military maps
 * and 1970s maps). Each entry is a Markdown file in src/content/blog/ whose
 * frontmatter carries the SEO metadata, key facts, FAQ, timeline and sources;
 * the Markdown body holds the essay itself.
 *
 * The four earlier long-form biographies (Mercator, William Smith, Ptolemy,
 * Al-Idrisi) remain in src/pages/blog/*.astro and src/lib/blog*.ts.
 */
export const BLOG_CLUSTERS = [
  'railway-route-maps',
  'atlases',
  'world-maps',
  'military-maps',
  '1970s-maps',
] as const;

export type BlogClusterId = (typeof BLOG_CLUSTERS)[number];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use an ISO date such as 2026-12-24');

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    /** Card and on-page title (also the H1 unless `headline` is set). */
    title: z.string().min(10),
    /** Optional SEO / Open Graph title without the site suffix. */
    seoTitle: z.string().min(10).optional(),
    /** Standfirst shown under the H1. */
    dek: z.string().min(40),
    /** Meta description, roughly 140–160 characters. */
    description: z.string().min(70).max(180),
    cluster: z.enum(BLOG_CLUSTERS),
    published: isoDate,
    updated: isoDate,
    /** Three-sentence summary shown in the TL;DR card. */
    tldr: z.string().min(120),
    tags: z.array(z.string().min(1)).min(3),
    keywords: z.array(z.string().min(2)).min(5),
    keyFacts: z
      .array(
        z.object({
          label: z.string().min(1),
          value: z.string().min(1),
        }),
      )
      .min(4),
    hero: z.object({
      src: z.string().startsWith('/blog/'),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      alt: z.string().min(20),
      caption: z.string().min(20),
      credit: z.string().min(5),
      /** Public source page for the image (Wikimedia Commons, Europeana…). */
      source: z.string().url(),
    }),
    og: z.object({
      src: z.string().startsWith('/blog/'),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      alt: z.string().min(20),
    }),
    /** Archive map records featured in the article and in "Explore more". */
    featuredMapIds: z.array(z.string().min(1)).min(2),
    /** Slugs of related posts (new content entries or legacy essays). */
    relatedPosts: z.array(z.string().min(1)).min(3),
    faq: z
      .array(
        z.object({
          question: z.string().min(10),
          answer: z.string().min(60),
        }),
      )
      .min(4),
    timeline: z
      .array(
        z.object({
          year: z.string().min(2),
          title: z.string().min(3),
          body: z.string().min(30),
        }),
      )
      .default([]),
    sources: z
      .array(
        z.object({
          label: z.string().min(2),
          href: z.string().url(),
          note: z.string().min(20),
        }),
      )
      .min(3),
    /** Optional further-reading list (books, atlases, guides). */
    books: z
      .array(
        z.object({
          title: z.string().min(2),
          author: z.string().optional(),
          note: z.string().optional(),
        }),
      )
      .default([]),
  }),
});

export const collections = { blog };
