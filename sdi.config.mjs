export default {
  siteId: "versiculo-interlineal",
  siteUrl: "https://versiculointerlineal.com",
  source: {
    distDir: "./dist",
    sitemapPath: "./dist/sitemap-0.xml",
    fallbackToHtmlScan: false,
  },
  normalization: { trailingSlash: "always" },
  statePath: "./.sdi/state.json",
  reportPath: "./.sdi/report.json",
  indexNow: { keyEnv: "INDEXNOW_KEY" },
};
