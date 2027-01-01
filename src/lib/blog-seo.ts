import { SITE } from '../config/site';
import type { BlogPostMeta, FaqItem } from '../types/blog';
import {
  mercatorAssets,
  mercatorBibliography,
  mercatorEuropeana,
  mercatorPost,
  mercatorWikidata,
} from './blog';
import { smithAssets, smithPost, smithWikidata } from './blog-william-smith';
import { ptolemyAssets, ptolemyPost, ptolemyWikidata } from './blog-claudius-ptolemy';
import { alIdrisiAssets, alIdrisiPost, alIdrisiWikidata } from './blog-al-idrisi';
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
      'In-depth guides to railway and route maps, atlases, world maps, military maps and 1970s maps, plus biographies of the cartographers and scholars behind them.',
    url: canonical,
    inLanguage: 'en-US',
    publisher: organizationRef(),
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
    blogPost: posts.map((post) => {
      const path = post.path ?? `/blog/${post.slug}/`;
      return {
        '@type': 'BlogPosting',
        '@id': `${absoluteUrl(path)}#article`,
        headline: post.headline,
        description: post.description,
        url: absoluteUrl(path),
        datePublished: post.datePublished,
        dateModified: post.dateModified,
        image: absoluteUrl(post.ogImage),
        author: {
          '@type': 'Organization',
          name: post.author.name,
          url: absoluteUrl(post.author.url),
        },
      };
    }),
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

/** Article JSON-LD for the William Smith post (about the Person defined by smithPersonJsonLd). */
export function smithArticleJsonLd(canonical: string) {
  const personId = `${canonical}#person`;
  const wikipedia = smithWikidata.wikipedia?.url ?? 'https://en.wikipedia.org/wiki/William_Smith_(lexicographer)';
  const dnb = 'https://en.wikisource.org/wiki/Dictionary_of_National_Biography,_1885-1900/Smith,_William_(1813-1893)';
  const eb1911 = 'https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Smith,_Sir_William';

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${canonical}#article`,
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: smithPost.headline,
    description: smithPost.description,
    image: [
      {
        '@type': 'ImageObject',
        url: absoluteUrl(smithPost.ogImage),
        width: smithAssets.og.width,
        height: smithAssets.og.height,
        caption: smithPost.ogImageAlt,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(smithAssets.hero.src),
        width: smithAssets.hero.width,
        height: smithAssets.hero.height,
        caption: smithPost.heroImageCaption,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(smithAssets.portrait.src),
        width: smithAssets.portrait.width,
        height: smithAssets.portrait.height,
        caption: smithAssets.portrait.alt,
      },
    ],
    datePublished: smithPost.datePublished,
    dateModified: smithPost.dateModified,
    inLanguage: 'en-US',
    wordCount: smithPost.wordCount,
    timeRequired: `PT${smithPost.readingMinutes}M`,
    articleSection: smithPost.category,
    genre: 'History of classical scholarship',
    keywords: smithPost.keywords.join(', '),
    author: {
      '@type': 'Organization',
      name: smithPost.author.name,
      url: absoluteUrl(smithPost.author.url),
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
      { '@type': 'Person', '@id': personId, name: 'William Smith' },
      {
        '@type': 'Thing',
        name: 'Dictionary of Greek and Roman Geography',
        sameAs: 'https://www.wikidata.org/wiki/Q742042',
      },
      {
        '@type': 'Thing',
        name: 'Dictionary of Greek and Roman Antiquities',
        sameAs: 'https://www.wikidata.org/wiki/Q783118',
      },
    ],
    mentions: [
      {
        '@type': 'Thing',
        name: 'Dictionary of Greek and Roman Biography and Mythology',
        sameAs: 'https://www.wikidata.org/wiki/Q1210336',
      },
      {
        '@type': 'Thing',
        name: 'A Dictionary of Christian Biography, Literature, Sects and Doctrines',
        sameAs: 'https://www.wikidata.org/wiki/Q116165803',
      },
      {
        '@type': 'Thing',
        name: 'Smith’s Bible Dictionary',
        sameAs: 'https://www.wikidata.org/wiki/Q7544840',
      },
    ],
    citation: [wikipedia, 'https://www.wikidata.org/wiki/Q559411', dnb, eb1911],
    isBasedOn: [wikipedia, 'https://www.wikidata.org/wiki/Q559411'],
  };
}

/** Standalone Person JSON-LD for William Smith, built from the cached Wikidata facts. */
export function smithPersonJsonLd(canonical: string) {
  const person = smithWikidata.person;

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${canonical}#person`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    name: person.name,
    givenName: 'William',
    familyName: 'Smith',
    alternateName: uniqueAlternateNames(person.aliases),
    description:
      'English lexicographer and classical editor (1813–1893), creator of the Dictionary of Greek and Roman Antiquities, Biography and Mythology, and Geography.',
    image: {
      '@type': 'ImageObject',
      url: absoluteUrl(smithAssets.portrait.src),
      width: smithAssets.portrait.width,
      height: smithAssets.portrait.height,
      caption: 'Sir George Reid’s portrait of William Smith (public domain)',
    },
    birthDate: person.birth?.iso ?? '1813-05-20',
    deathDate: person.death?.iso ?? '1893-10-07',
    birthPlace: {
      '@type': 'Place',
      name: 'Enfield',
      containedInPlace: { '@type': 'Place', name: 'Middlesex, England' },
    },
    deathPlace: {
      '@type': 'Place',
      name: person.deathPlace?.name ?? 'London',
      containedInPlace: { '@type': 'Place', name: 'England' },
    },
    nationality: 'English',
    jobTitle: ['Lexicographer', 'Classical scholar', 'Editor', 'Translator', 'Writer'],
    knowsAbout: [
      'Classical antiquity',
      'Ancient geography',
      'Greek and Latin literature',
      'Lexicography',
      'Biblical studies',
      'Classical education',
    ],
    knowsLanguage: ['English', 'Latin', 'Ancient Greek'],
    alumniOf: [
      {
        '@type': 'CollegeOrUniversity',
        name: 'University College London',
        sameAs: 'https://www.wikidata.org/wiki/Q193196',
      },
    ],
    award: ['Knight Bachelor (1892)'],
    sameAs: smithWikidata.sameAs,
  };
}

/** Article JSON-LD for the Claudius Ptolemy post (about the Person defined by ptolemyPersonJsonLd). */
export function ptolemyArticleJsonLd(canonical: string) {
  const personId = `${canonical}#person`;
  const wikipedia = ptolemyWikidata.wikipedia?.url ?? 'https://en.wikipedia.org/wiki/Ptolemy';

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${canonical}#article`,
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: ptolemyPost.headline,
    description: ptolemyPost.description,
    image: [
      {
        '@type': 'ImageObject',
        url: absoluteUrl(ptolemyPost.ogImage),
        width: ptolemyAssets.og.width,
        height: ptolemyAssets.og.height,
        caption: ptolemyPost.ogImageAlt,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(ptolemyAssets.hero.src),
        width: ptolemyAssets.hero.width,
        height: ptolemyAssets.hero.height,
        caption: ptolemyPost.heroImageCaption,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(ptolemyAssets.portrait.src),
        width: ptolemyAssets.portrait.width,
        height: ptolemyAssets.portrait.height,
        caption: ptolemyAssets.portrait.alt,
      },
    ],
    datePublished: ptolemyPost.datePublished,
    dateModified: ptolemyPost.dateModified,
    inLanguage: 'en-US',
    wordCount: ptolemyPost.wordCount,
    timeRequired: `PT${ptolemyPost.readingMinutes}M`,
    articleSection: ptolemyPost.category,
    genre: 'History of science and cartography',
    keywords: ptolemyPost.keywords.join(', '),
    author: {
      '@type': 'Organization',
      name: ptolemyPost.author.name,
      url: absoluteUrl(ptolemyPost.author.url),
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
      { '@type': 'Person', '@id': personId, name: 'Claudius Ptolemy' },
      {
        '@type': 'Thing',
        name: 'Ptolemy’s Geography',
        sameAs: 'https://www.wikidata.org/wiki/Q1194350',
      },
      {
        '@type': 'Thing',
        name: 'Almagest',
        sameAs: 'https://www.wikidata.org/wiki/Q155952',
      },
      {
        '@type': 'Thing',
        name: 'Tetrabiblos',
        sameAs: 'https://www.wikidata.org/wiki/Q1879027',
      },
    ],
    mentions: [
      {
        '@type': 'Thing',
        name: 'Ptolemy’s world map',
        sameAs: 'https://www.wikidata.org/wiki/Q1241342',
      },
      {
        '@type': 'Thing',
        name: 'Handy Tables',
        sameAs: 'https://www.wikidata.org/wiki/Q42190733',
      },
      {
        '@type': 'Thing',
        name: 'Optics (Ptolemy)',
        sameAs: 'https://www.wikidata.org/wiki/Q48995887',
      },
      {
        '@type': 'Thing',
        name: 'Canon of Kings',
        sameAs: 'https://www.wikidata.org/wiki/Q1723863',
      },
      {
        '@type': 'Person',
        name: 'Gerardus Mercator',
        sameAs: 'https://www.wikidata.org/wiki/Q6353',
      },
      {
        '@type': 'Person',
        name: 'William Smith',
        sameAs: 'https://www.wikidata.org/wiki/Q559411',
      },
    ],
    citation: [wikipedia, 'https://www.wikidata.org/wiki/Q34943'],
    isBasedOn: [wikipedia, 'https://www.wikidata.org/wiki/Q34943'],
  };
}

/** Standalone Person JSON-LD for Claudius Ptolemy, built from the cached Wikidata facts. */
export function ptolemyPersonJsonLd(canonical: string) {
  const person = ptolemyWikidata.person;
  const alternateNames = ['Ptolemy', ...person.aliases].filter(
    (alias, index, all) => all.indexOf(alias) === index,
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${canonical}#person`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    name: 'Claudius Ptolemy',
    givenName: 'Claudius',
    familyName: 'Ptolemy',
    alternateName: alternateNames,
    description:
      'Greco-Roman astronomer, geographer and mathematician (c. 100–c. 170 CE), author of the Almagest, the Geography and the Tetrabiblos.',
    image: {
      '@type': 'ImageObject',
      url: absoluteUrl(ptolemyAssets.portrait.src),
      width: ptolemyAssets.portrait.width,
      height: ptolemyAssets.portrait.height,
      caption: 'Theodor de Bry’s 1596 portrait of Claudius Ptolemy (public domain)',
    },
    birthDate: person.birth?.iso ?? '0100',
    deathDate: person.death?.iso ?? '0170',
    birthPlace: {
      '@type': 'Place',
      name: person.birthPlace?.name ?? 'Ptolemais Hermiou',
      containedInPlace: { '@type': 'Place', name: 'Roman Egypt' },
    },
    deathPlace: {
      '@type': 'Place',
      name: person.deathPlace?.name ?? 'Alexandria',
      containedInPlace: { '@type': 'Place', name: 'Roman Egypt' },
    },
    nationality: 'Greco-Roman',
    jobTitle: ['Astronomer', 'Geographer', 'Mathematician', 'Astrologer', 'Music theorist'],
    knowsAbout: [
      'Astronomy',
      'Geography',
      'Cartography',
      'Mathematics',
      'Astrology',
      'Optics',
      'Music theory',
      'Ptolemaic system',
      'Ptolemy’s Geography',
      'Almagest',
    ],
    knowsLanguage: ['Ancient Greek'],
    sameAs: ptolemyWikidata.sameAs,
  };
}

/** Article JSON-LD for the Al-Idrisi post (about the Person defined by alIdrisiPersonJsonLd). */
export function alIdrisiArticleJsonLd(canonical: string) {
  const personId = `${canonical}#person`;
  const wikipedia = alIdrisiWikidata.wikipedia?.url ?? 'https://en.wikipedia.org/wiki/Muhammad_al-Idrisi';

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${canonical}#article`,
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    headline: alIdrisiPost.headline,
    description: alIdrisiPost.description,
    image: [
      {
        '@type': 'ImageObject',
        url: absoluteUrl(alIdrisiPost.ogImage),
        width: alIdrisiAssets.og.width,
        height: alIdrisiAssets.og.height,
        caption: alIdrisiPost.ogImageAlt,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(alIdrisiAssets.hero.src),
        width: alIdrisiAssets.hero.width,
        height: alIdrisiAssets.hero.height,
        caption: alIdrisiPost.heroImageCaption,
      },
      {
        '@type': 'ImageObject',
        url: absoluteUrl(alIdrisiAssets.portrait.src),
        width: alIdrisiAssets.portrait.width,
        height: alIdrisiAssets.portrait.height,
        caption: alIdrisiAssets.portrait.alt,
      },
    ],
    datePublished: alIdrisiPost.datePublished,
    dateModified: alIdrisiPost.dateModified,
    inLanguage: 'en-US',
    wordCount: alIdrisiPost.wordCount,
    timeRequired: `PT${alIdrisiPost.readingMinutes}M`,
    articleSection: alIdrisiPost.category,
    genre: 'History of cartography',
    keywords: alIdrisiPost.keywords.join(', '),
    author: {
      '@type': 'Organization',
      name: alIdrisiPost.author.name,
      url: absoluteUrl(alIdrisiPost.author.url),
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
      { '@type': 'Person', '@id': personId, name: 'Al-Idrisi' },
      {
        '@type': 'Thing',
        name: 'Tabula Rogeriana',
        sameAs: 'https://www.wikidata.org/wiki/Q1089336',
      },
      {
        '@type': 'Thing',
        name: 'Kitāb Nuzhat al-muštāq',
        sameAs: 'https://www.wikidata.org/wiki/Q42191879',
      },
    ],
    mentions: [
      {
        '@type': 'Thing',
        name: 'Geographia nubiensis',
      },
      {
        '@type': 'Person',
        name: 'Roger II of Sicily',
        sameAs: 'https://www.wikidata.org/wiki/Q193901',
      },
      {
        '@type': 'Person',
        name: 'Claudius Ptolemy',
        sameAs: 'https://www.wikidata.org/wiki/Q34943',
      },
      {
        '@type': 'Person',
        name: 'Gerardus Mercator',
        sameAs: 'https://www.wikidata.org/wiki/Q6353',
      },
      {
        '@type': 'Person',
        name: 'William Smith',
        sameAs: 'https://www.wikidata.org/wiki/Q559411',
      },
    ],
    citation: [wikipedia, 'https://www.wikidata.org/wiki/Q173441'],
    isBasedOn: [wikipedia, 'https://www.wikidata.org/wiki/Q173441'],
  };
}

/** Standalone Person JSON-LD for Al-Idrisi, built from the cached Wikidata facts. */
export function alIdrisiPersonJsonLd(canonical: string) {
  const person = alIdrisiWikidata.person;
  const alternateNames = [person.name, ...person.aliases].filter(
    (alias, index, all) => alias && all.indexOf(alias) === index && alias !== 'Al-Idrisi',
  );

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${canonical}#person`,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    name: 'Al-Idrisi',
    givenName: 'Muhammad',
    familyName: 'al-Idrisi',
    alternateName: alternateNames,
    description:
      'Arab geographer and cartographer (c. 1100–1165/66) who served Roger II of Sicily and created the Tabula Rogeriana and the Book of Roger.',
    image: {
      '@type': 'ImageObject',
      url: absoluteUrl(alIdrisiAssets.portrait.src),
      width: alIdrisiAssets.portrait.width,
      height: alIdrisiAssets.portrait.height,
      caption: 'A later imaginary sketch of al-Idrisi (public domain)',
    },
    birthDate: person.birth?.iso ?? '1100',
    deathDate: person.death?.iso ?? '1165',
    birthPlace: {
      '@type': 'Place',
      name: 'Ceuta',
      containedInPlace: { '@type': 'Place', name: 'Almoravid dynasty' },
    },
    deathPlace: {
      '@type': 'Place',
      name: person.deathPlace?.name ?? 'Sicily',
      containedInPlace: { '@type': 'Place', name: 'Kingdom of Sicily' },
    },
    nationality: 'Arab',
    jobTitle: ['Geographer', 'Cartographer', 'Scholar', 'Writer'],
    knowsAbout: [
      'Geography',
      'Cartography',
      'Medieval geography',
      'Al-Andalus',
      'Mediterranean world',
      'Norman Sicily',
      'Tabula Rogeriana',
      'Kitāb Nuzhat al-muštāq',
    ],
    knowsLanguage: ['Arabic'],
    notableWorks: person.notableWorks.map((work) => ({
      '@type': 'CreativeWork',
      name: work.name,
      sameAs: `https://www.wikidata.org/wiki/${work.wikidata}`,
    })),
    sameAs: alIdrisiWikidata.sameAs,
  };
}

function uniqueAlternateNames(aliases: string[]) {
  return aliases.filter((alias) => alias !== 'William Smith');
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
