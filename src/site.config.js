// Single source of truth for the legal pages, the SEO tags, robots.txt and sitemap.xml.
// `npm run check:site` lists any required field left empty.
export default {
  name: "Horizontal Memory",
  tagline: "Un journal de lumière, de janvier à décembre.",
  description:
    "Horizontal Memory est un journal intime visuel : une photo, une date, quelques mots. Défile de janvier à décembre à travers des souvenirs en lumière néon. Projet de portfolio, 100 % local, sans cookie.",
  locale: "fr_FR",
  lang: "fr",
  themeColor: "#000000",
  lastUpdated: "2026-12-03",

  // Public URL, without trailing slash.
  url: "https://horizontal-memory.vercel.app",

  // Legal identity of the publisher.
  author: {
    name: "Imane Shaiba",
    status: "Particulier — site personnel non commercial (projet de portfolio)",
    email: "imane.shaiba@outlook.com",
  },

  host: {
    name: "Vercel Inc.",
    address: "440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis",
    url: "https://vercel.com",
  },

  repository: "https://github.com/imaneshaiba-beep/horizontal-memory",
};
