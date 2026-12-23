import { SITE } from '../config/site';
import type { BlogPostMeta, FaqItem } from '../types/blog';
import {
  mercatorAssets,
  mercatorBibliography,
  mercatorEuropeana,
  mercatorPost,
  mercatorWikidata,
} from './blog';
import { absoluteUrl } from './seo';

const BLOG_NAME = `${SITE.name} Blog`;
const BLOG_URL = absoluteUrl('/blog/');

function organizationRef() {
  return {
    '@type': 'Organization',
    '@id': `${SITE.url}/#organization`,
    name: SITE.name,
    url: SITE.url,
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/favicon.svg'),
      width: 64,
      height: 64,
    },
  };
}

/** Blog index: Blog + BreadcrumbList JSON-LD for /blog/. */
export function blogIndexJsonLd(posts: BlogPostMeta[], canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': ['Blog', 'CollectionPage'],
    '@id': `${canonical}#blog`,
    name: BLOG_NAME,
    description:
      'In-depth guides to cartographers, atlases, globes and map projections, researched from open cultural heritage data.',
    url: canonical,
    inLanguage: 'en-US',
    publisher: organizationRef(),
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
    blogPost: posts.map((post) => ({
      '@type': 'BlogPosting',
      '@id': `${absoluteUrl(`/blog/${post.slug}/`)}#article`,
      headline: post.headline,
      description: post.description,
      url: absoluteUrl(`/blog/${post.slug}/`),
      datePublished: post.datePublished,
      dateModified: post.dateModified,
      image: absoluteUrl(post.ogImage),
      author: {
        '@type': 'Organization',
        name: post.author.name,
        url: absoluteUrl(post.author.url),
      },
    })),
  };
}

/** Article JSON-LD for the Mercator post (about the Person defined by personJsonLd). */
export function mercatorArticleJsonLd(canonical: string) {
  const personId = `${canonical}#person`;
  const wikipedia = mercatorWikidata.wikipedia?.url ?? 'https://en.wikipedia.org/wiki/Gerardus_Mercator';
  const imageUrls = [
    absoluteUrl(mercatorPost.ogImage),
    absoluteUrl(mercatorAssets.worldMap.src),
    absoluteUrl(mercatorAssets.portrait.src),
  ];

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${canonical}#article`,
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: mercatorPost.headline,
    description: mercatorPost.description,
    image: [
      {
        '@type': 'ImageObject',
        url: imageUrls[0],
        width: mercatorAssets.og.width,
        height: mercatorAssets.og.height,
        caption: mercatorPost.ogImageAlt,
      },
      {
        '@type': 'ImageObject',
        url: imageUrls[1],
        width: mercatorAssets.worldMap.width,
        height: mercatorAssets.worldMap.height,
        caption: mercatorPost.heroImageCaption,
      },
      {
        '@type': 'ImageObject',
        url: imageUrls[2],
        width: mercatorAssets.portrait.width,
        height: mercatorAssets.portrait.height,
        caption: mercatorAssets.portrait.alt,
      },
    ],
    datePublished: mercatorPost.datePublished,
    dateModified: mercatorPost.dateModified,
    inLanguage: 'en-US',
    wordCount: mercatorPost.wordCount,
    timeRequired: `PT${mercatorPost.readingMinutes}M`,
    articleSection: mercatorPost.category,
    genre: 'History of cartography',
    keywords: mercatorPost.keywords.join(', '),
    author: {
      '@type': 'Organization',
      name: mercatorPost.author.name,
      url: absoluteUrl(mercatorPost.author.url),
    },
    publisher: organizationRef(),
    isAccessibleForFree: true,
    isPartOf: {
      '@type': 'Blog',
      '@id': `${BLOG_URL}#blog`,
      name: BLOG_NAME,
      url: BLOG_URL,
    },
    about: [
      { '@type': 'Person', '@id': personId, name: 'Gerardus Mercator' },
      {
        '@type': 'Thing',
        name: 'Mercator projection',
        sameAs: 'https://www.wikidata.org/wiki/Q309372',
      },
      {
        '@type': 'Thing',
        name: 'Mercator 1569 world map',
        sameAs: 'https://www.wikidata.org/wiki/Q6818052',
      },
    ],
    mentions: [
      { '@type': 'Thing', name: 'Atlas sive Cosmographicae Meditationes', sameAs: 'https://www.wikidata.org/wiki/Q26709039' },
      { '@type': 'Thing', name: 'Atlas Minor', sameAs: 'https://www.wikidata.org/wiki/Q130393823' },
      { '@type': 'Thing', name: 'Web Mercator', sameAs: 'https://www.wikidata.org/wiki/Q18155718' },
      { '@type': 'Thing', name: 'Ptolemy’s Geography', sameAs: 'https://www.wikidata.org/wiki/Q1194350' },
    ],
    citation: [wikipedia, 'https://www.wikidata.org/wiki/Q6353'],
    isBasedOn: [wikipedia, 'https://www.wikidata.org/wiki/Q6353'],
  };
}

/** Standalone Person JSON-LD for Gerardus Mercator, built from the cached Wikidata facts. */
export function mercatorPersonJsonLd(canonical: string) {
  const person = mercatorWikidata.person;
  const qidOf = (id: string) => `https://www.wikidata.org/wiki/${id}`;

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${canonical}#person`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    name: person.name,
    givenName: 'Gerardus',
    familyName: 'Mercator',
    alternateName: [
      'Gerard Kremer',
      'Geert Kremer',
      'Gerhard Kremer',
      'Gerardus Mercator Rupelmundanus',
    ],
    description:
      'Flemish cartographer, cosmographer and engraver (1512–1594), creator of the 1569 world map and the map projection that carries his name.',
    image: {
      '@type': 'ImageObject',
      url: absoluteUrl(mercatorAssets.portrait.src),
      width: mercatorAssets.portrait.width,
      height: mercatorAssets.portrait.height,
      caption: 'Frans Hogenberg’s 1574 portrait of Gerardus Mercator (public domain)',
    },
    birthDate: person.birth?.iso ?? '1512-03-05',
    deathDate: person.death?.iso ?? '1594-12-02',
    birthPlace: {
      '@type': 'Place',
      name: person.birthPlace?.name ?? 'Rupelmonde',
      containedInPlace: { '@type': 'Place', name: 'Habsburg Netherlands' },
    },
    deathPlace: {
      '@type': 'Place',
      name: person.deathPlace?.name ?? 'Duisburg',
      containedInPlace: { '@type': 'Place', name: 'Holy Roman Empire' },
    },
    nationality: 'Flemish',
    jobTitle: ['Cartographer', 'Cosmographer', 'Globe maker', 'Engraver', 'Mathematician'],
    knowsAbout: [
      'Cartography',
      'Geography',
      'Astronomy',
      'Mathematics',
      'Chronology',
      'Globe making',
      'Mercator projection',
      'Ptolemy’s Geographia',
    ],
    knowsLanguage: ['Latin', 'Dutch'],
    alumniOf: [
      {
        '@type': 'CollegeOrUniversity',
        name: 'Old University of Leuven',
        sameAs: qidOf('Q693380'),
      },
    ],
    spouse: person.spouses.map((spouse) => ({
      '@type': 'Person',
      name: spouse.name,
      sameAs: qidOf(spouse.wikidata),
    })),
    children: person.children.map((child) => ({
      '@type': 'Person',
      name: child.name,
      sameAs: qidOf(child.wikidata),
    })),
    sameAs: mercatorWikidata.sameAs,
  };
}

/** FAQPage JSON-LD. The same questions and answers are rendered visibly on the page. */
export function faqJsonLd(items: FaqItem[], canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    '@id': `${canonical}#faq`,
    url: `${canonical}#faq`,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

/** Dataset metadata block for the cached editorial data used by the article. */
export function mercatorDatasetJsonLd(canonical: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': `${canonical}#dataset`,
    name: 'Gerardus Mercator editorial dataset',
    description:
      'Cached build-time snapshot of Europeana records, Wikidata facts and Open Library bibliography about Gerardus Mercator used by this article.',
    dateModified: mercatorEuropeana.meta.generatedAt.slice(0, 10),
    creator: { '@type': 'Organization', name: SITE.name, url: SITE.url },
    isBasedOn: [
      {
        '@type': 'Dataset',
        name: 'Europeana Search API',
        url: 'https://api.europeana.eu/',
        description: `${mercatorEuropeana.meta.fetched} records for agent entity ${mercatorEuropeana.meta.entity}.`,
      },
      {
        '@type': 'Dataset',
        name: 'Wikidata',
        url: 'https://www.wikidata.org/wiki/Q6353',
      },
      {
        '@type': 'Dataset',
        name: 'Open Library',
        url: 'https://openlibrary.org/authors/OL144434A',
        description: `${mercatorBibliography.recommended.length} recommended books and ${mercatorBibliography.historical.length} historical works/editions.`,
      },
    ],
  };
}
