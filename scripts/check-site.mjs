// Verifies that nothing personal is left to fill in before the site goes public.
//   npm run check:site        → exits 1 if something is missing
//   node scripts/check-site.mjs --warn   → only prints (used before every build)
import site from "../src/site.config.js";

const warnOnly = process.argv.includes("--warn");
const missing = [];
if (!site.url) missing.push("url — l'adresse publique du site (src/site.config.js)");
if (!site.author.name) missing.push("author.name — ton nom, requis par les mentions légales");
if (!site.author.email) missing.push("author.email — une adresse de contact publique");
if (!site.repository) missing.push("repository — l'adresse du dépôt GitHub");

if (!missing.length) {
  console.log("✓ Configuration du site complète.");
  process.exit(0);
}
const out = `\n${warnOnly ? "⚠" : "✗"} Il reste ${missing.length} champ(s) à compléter avant de publier :\n${missing.map((m) => `   • ${m}`).join("\n")}\n`;
console.log(out);
process.exit(warnOnly ? 0 : 1);
