/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Host canónico usado para canonical, Open Graph, Twitter y sitemap. */
  readonly VITE_SITE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
