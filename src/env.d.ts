/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Google AdSense publisher ID, e.g. ca-pub-1234567890123456. Leave unset to disable ads. */
  readonly PUBLIC_ADSENSE_CLIENT?: string;
  /** AdSense ad unit slot used inside blog articles. */
  readonly PUBLIC_ADSENSE_SLOT_IN_ARTICLE?: string;
  /** AdSense ad unit slot used in the article sidebar. */
  readonly PUBLIC_ADSENSE_SLOT_SIDEBAR?: string;
  /** AdSense ad unit slot used on the blog index. */
  readonly PUBLIC_ADSENSE_SLOT_INDEX?: string;
  /** Optional Europeana Search API key; the public demo key is used when unset. */
  readonly PUBLIC_EUROPEANA_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
