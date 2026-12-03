import { useEffect, useRef, useState } from "react";
import site from "@/site.config.js";
import { useReducedMotion } from "@/hooks.js";
import { clearEntries } from "@/storage.js";

// One single page holds everything; each key below is also a deep link that scrolls to its section.
export const LEGAL_HOME = "informations";
export const isLegalRoute = (r) => r === LEGAL_HOME || r in LEGAL_ROUTES;

export const LEGAL_ROUTES = {
  "mentions-legales": "Mentions légales",
  confidentialite: "Confidentialité et cookies",
  accessibilite: "Déclaration d'accessibilité",
  credits: "Crédits",
};

// A field the owner still has to fill in stays visible, so it can never go online unnoticed.
const Field = ({ value, label }) => (value ? <>{value}</> : <mark className="bg-[#ffe600] px-1 text-black">[À COMPLÉTER : {label}]</mark>);

const A = ({ href, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="underline decoration-white/40 underline-offset-4 hover:decoration-white"
  >
    {children}
    <span className="sr-only"> (s'ouvre dans un nouvel onglet)</span>
  </a>
);

const H3 = ({ children }) => (
  <h3 className="mb-2 mt-8 font-title text-lg font-black uppercase leading-[1] tracking-[-0.01em] md:text-xl">{children}</h3>
);

function ClearData() {
  const [done, setDone] = useState(false);
  const clear = async () => {
    try {
      await clearEntries();
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k.startsWith("hm-")).map((k) => caches.delete(k)));
      }
      const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? [];
      await Promise.all(regs.map((r) => r.unregister()));
    } finally {
      setDone(true);
    }
  };
  return (
    <div className="mt-6">
      <button
        onClick={clear}
        className="min-h-11 border border-white/60 px-5 py-3 font-sans text-[11px] font-extrabold uppercase tracking-[0.2em] transition-colors hover:bg-white hover:text-black"
      >
        Effacer toutes mes données
      </button>
      <p role="status" className="mt-3 text-sm text-white/80">
        {done ? "Les souvenirs que tu as ajoutés et le cache hors ligne ont été effacés de cet appareil." : ""}
      </p>
    </div>
  );
}

function MentionsLegales() {
  const { author, host } = site;
  return (
    <>
      <H3>Éditeur du site</H3>
      <p>
        <strong>{site.name}</strong> est un site personnel à but non commercial, réalisé dans le cadre d'un projet de portfolio.
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>
          Éditeur et directeur de la publication : <Field value={author.name} label="Prénom Nom" />
        </li>
        <li>Statut : {author.status}</li>
        <li>
          Contact : <Field value={author.email} label="adresse e-mail de contact" />
        </li>
      </ul>

      <H3>Hébergement</H3>
      <p>
        Le site est hébergé par <strong>{host.name}</strong>, {host.address}. <A href={host.url}>{host.url.replace("https://", "")}</A>
      </p>

      <H3>Propriété intellectuelle</H3>
      <ul className="mt-3 list-disc space-y-2 pl-5">
        <li>
          <strong>Code source</strong> : licence MIT, voir le fichier LICENSE
          {site.repository ? (
            <>
              {" "}
              du <A href={site.repository}>dépôt du projet</A>
            </>
          ) : (
            " du dépôt du projet"
          )}
          .
        </li>
        <li>
          <strong>Photographies</strong> : issues d'<A href="https://unsplash.com">Unsplash</A> et utilisées selon la{" "}
          <A href="https://unsplash.com/license">licence Unsplash</A>. Elles restent la propriété de leurs auteurs. Voir la page Crédits.
        </li>
        <li>
          <strong>Typographie</strong> : Archivo, sous licence SIL Open Font 1.1, hébergée sur ce site.
        </li>
        <li>
          <strong>Textes, légendes et conception</strong> : © {new Date().getFullYear()} <Field value={author.name} label="Prénom Nom" />.
          Tous droits réservés, sauf mention contraire.
        </li>
      </ul>

      <H3>Responsabilité</H3>
      <p>
        Les informations de ce site sont données à titre indicatif et peuvent évoluer. Les souvenirs que tu ajoutes (image, date, texte)
        restent enregistrés uniquement dans ton navigateur : tu es responsable de leur contenu.
      </p>

      <H3>Liens externes</H3>
      <p>Les liens vers des sites tiers sont fournis pour information. L'éditeur n'exerce aucun contrôle sur leur contenu.</p>

      <H3>Droit applicable</H3>
      <p>Le présent site est soumis au droit français.</p>
    </>
  );
}

function Confidentialite() {
  const { author } = site;
  return (
    <>
      <H3>En bref</H3>
      <p className="text-lg font-semibold leading-snug">
        Ce site ne collecte aucune donnée personnelle, n'utilise aucun cookie, aucun traceur, aucun outil de mesure d'audience et n'envoie
        rien à personne.
      </p>
      <p className="mt-3">
        La caméra n'est utilisée que si tu actives toi-même la navigation à la main : les images sont analysées dans ton navigateur et ne
        sont ni enregistrées ni transmises.
      </p>

      <H3>Responsable du traitement</H3>
      <p>
        <Field value={author.name} label="Prénom Nom" /> — contact : <Field value={author.email} label="adresse e-mail de contact" />.
      </p>

      <H3>Données enregistrées sur ton appareil</H3>
      <p>
        Quand tu ajoutes un souvenir (photo, date, texte), il est conservé dans la base de données locale de ton navigateur (IndexedDB, base{" "}
        <code>horizontal-memory</code>). Cette information ne quitte jamais ton appareil : elle n'est pas transmise à l'éditeur. Ce stockage
        est strictement nécessaire à la fonction que tu demandes (retrouver tes souvenirs à ta prochaine visite) et ne nécessite donc pas de
        consentement.
      </p>
      <p className="mt-3">
        Le site installe aussi un <em>service worker</em> et un cache pour fonctionner hors ligne : ils ne contiennent que les fichiers du
        site (pages, photographies, polices).
      </p>
      <p className="mt-3">
        Ces souvenirs restent sur cet appareil, dans ce navigateur. Ils disparaissent si tu effaces les données du site, si tu les supprimes
        en désinstallant l'application, ou en navigation privée. Garde toujours tes photos originales.
      </p>
      <ClearData />

      <H3>Navigation à la main (caméra, optionnelle)</H3>
      <p>
        Le bouton « Main » permet de naviguer en pointant l'index vers la caméra. Elle ne s'allume <strong>que si tu cliques dessus</strong>{" "}
        et que tu acceptes la demande d'autorisation de ton navigateur ; elle s'éteint quand tu le désactives, quand tu quittes l'onglet ou
        quand tu quittes la page. Rien n'est affiché à l'écran : l'image de la caméra n'est jamais montrée.
      </p>
      <p className="mt-3">
        La détection de la main est faite par <A href="https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker">MediaPipe</A>,
        exécuté entièrement dans ton navigateur (WebAssembly). Le modèle et le moteur sont hébergés sur ce site : aucune image, aucun point
        de repère de la main et aucune donnée biométrique n'est enregistré, conservé ni envoyé, ni à l'éditeur ni à un tiers. Seul un
        déplacement du doigt, converti en défilement, est utilisé, puis oublié.
      </p>

      <H3>Tes photos</H3>
      <p>
        La photo que tu choisis n'est envoyée nulle part. Elle est redimensionnée dans ton navigateur, ce qui retire au passage ses
        métadonnées (dont la position GPS), puis enregistrée sur ton appareil.
      </p>

      <H3>Polices et ressources tierces</H3>
      <p>
        Les polices sont hébergées sur ce site : aucune requête n'est envoyée à Google Fonts ni à un autre service tiers. Aucune vidéo,
        carte ou réseau social n'est intégré.
      </p>

      <H3>Journaux de l'hébergeur</H3>
      <p>
        Comme tout serveur web, l'hébergeur ({site.host.name}) peut enregistrer des journaux techniques (adresse IP, date, page demandée)
        pour assurer la sécurité et le fonctionnement du service, selon sa propre politique de confidentialité.
      </p>

      <H3>Tes droits</H3>
      <p>
        Conformément au RGPD et à la loi Informatique et Libertés, tu disposes d'un droit d'accès, de rectification, d'effacement, de
        limitation et d'opposition. L'éditeur ne détenant aucune donnée te concernant, tu peux exercer l'essentiel de ces droits toi-même
        avec le bouton ci-dessus. Pour toute question : <Field value={author.email} label="adresse e-mail de contact" />. En cas de
        désaccord, tu peux saisir la <A href="https://www.cnil.fr/fr/plaintes">CNIL</A>.
      </p>
    </>
  );
}

function Accessibilite() {
  const { author } = site;
  return (
    <>
      <H3>Engagement</H3>
      <p>
        {site.name} s'efforce de respecter les <A href="https://www.w3.org/TR/WCAG22/">WCAG 2.2</A> au niveau AA et le{" "}
        <A href="https://accessibilite.numerique.gouv.fr/">RGAA 4</A>. Cette déclaration s'applique à l'ensemble du site.
      </p>

      <H3>État de conformité</H3>
      <p>
        Le site n'a pas fait l'objet d'un audit externe. Il est considéré comme <strong>partiellement conforme</strong> : des tests ont été
        réalisés au clavier et sur plusieurs tailles d'écran, mais l'absence de non-conformité ne peut pas être garantie.
      </p>

      <H3>Ce qui est en place</H3>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>Navigation complète au clavier : flèches, Page précédente/suivante, Début/Fin, boutons « Précédent » et « Suivant ».</li>
        <li>Alternative à tous les gestes de défilement et de glissement : des boutons visibles font la même chose.</li>
        <li>Chaque photographie a une description textuelle ; le souvenir affiché est annoncé aux lecteurs d'écran.</li>
        <li>Lien d'évitement, repères de page (en-tête, contenu principal, pied de page), boîtes de dialogue avec gestion du focus.</li>
        <li>Respect de la préférence « réduire les animations » : transitions et effets de mouvement atténués.</li>
        <li>Alternative statique si WebGL n'est pas disponible. Contrastes de texte vérifiés sur fond sombre.</li>
        <li>
          La navigation à la main (caméra) est un complément facultatif : elle ne remplace ni le clavier, ni les boutons, ni la molette.
        </li>
      </ul>

      <H3>Limites connues</H3>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>
          Le rendu des photographies utilise WebGL : le contenu est donc dessiné dans un canevas, avec une alternative textuelle séparée.
        </li>
        <li>
          Le texte posé sur les photographies dépend de l'image ; des voiles sombres garantissent la lisibilité, mais pas sur tous les
          fonds.
        </li>
        <li>Les photos que tu ajoutes n'ont pas de description propre : le texte du champ « Quelques mots » en tient lieu.</li>
      </ul>

      <H3>Signaler un problème</H3>
      <p>
        Si tu n'arrives pas à accéder à un contenu, écris à <Field value={author.email} label="adresse e-mail de contact" />. Sans réponse
        satisfaisante, tu peux saisir le <A href="https://formulaire.defenseurdesdroits.fr/">Défenseur des droits</A>.
      </p>
      <p className="mt-3 text-sm text-white/80">Déclaration établie le {site.lastUpdated}.</p>
    </>
  );
}

function Credits() {
  return (
    <>
      <H3>Photographies</H3>
      <p>
        Toutes les photographies de la démonstration proviennent d'<A href="https://unsplash.com">Unsplash</A> et sont utilisées selon la{" "}
        <A href="https://unsplash.com/license">licence Unsplash</A>, qui autorise l'usage gratuit sans attribution obligatoire. Merci aux
        photographes de la communauté Unsplash, dont le travail rend ce projet possible. Les photographies restent la propriété de leurs
        auteurs.
      </p>

      <H3>Typographie</H3>
      <p>
        <A href="https://fonts.google.com/specimen/Archivo">Archivo</A> par Omnibus-Type, licence{" "}
        <A href="https://openfontlicense.org">SIL Open Font 1.1</A>.
      </p>

      <H3>Technologies</H3>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        <li>React, Vite, Tailwind CSS — licence MIT</li>
        <li>three.js et @react-three/fiber (rendu WebGL) — licence MIT</li>
        <li>
          <A href="https://ai.google.dev/edge/mediapipe/solutions/guide">MediaPipe Tasks Vision</A> et son modèle Hand Landmarker (Google) —
          licence Apache 2.0, hébergés sur ce site
        </li>
        <li>
          Boundary d'erreur WebGL adapté du composant Spiral 3D Slider de <A href="https://componentry.dev">Componentry</A>
        </li>
      </ul>
    </>
  );
}

const PAGES = {
  "mentions-legales": MentionsLegales,
  confidentialite: Confidentialite,
  accessibilite: Accessibilite,
  credits: Credits,
};

export default function LegalPage({ route }) {
  const scroller = useRef(null);
  const reduced = useReducedMotion();
  const target = route in LEGAL_ROUTES ? route : null;

  useEffect(() => {
    const prev = document.title;
    document.title = `Informations légales — ${site.name}`;
    return () => {
      document.title = prev;
    };
  }, []);

  // Deep links (#/credits…) scroll to their section; the bare page starts at the top.
  useEffect(() => {
    const behavior = reduced ? "auto" : "smooth";
    if (target) {
      const el = document.getElementById(`sec-${target}`);
      el?.scrollIntoView({ behavior, block: "start" });
      el?.focus({ preventScroll: true });
    } else {
      scroller.current?.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [target, reduced]);

  return (
    <div ref={scroller} className="h-app overflow-y-auto bg-black text-white [scrollbar-color:#444_#000]">
      <a href="#legal-contenu" className="skip-link">
        Aller au contenu
      </a>
      <header className="mx-auto flex max-w-3xl items-start justify-between px-6 pt-8 md:pt-10">
        <a
          href="#/"
          lang="en"
          translate="no"
          className="font-title text-[1.35rem] font-black uppercase leading-[0.88] tracking-[-0.02em] md:text-[1.9rem]"
        >
          Horizontal
          <br />
          Memory
        </a>
        <a
          href="#/"
          className="inline-flex min-h-11 items-center border-b border-white/60 font-sans text-[11px] font-extrabold uppercase tracking-[0.22em] hover:border-white"
        >
          ← Retour au site
        </a>
      </header>

      <main
        id="legal-contenu"
        tabIndex={-1}
        className="mx-auto max-w-3xl px-6 pb-24 pt-12 font-sans text-[1rem] leading-relaxed text-white/90 outline-none"
      >
        <h1 className="font-title text-4xl font-black uppercase leading-[0.9] tracking-[-0.03em] md:text-6xl">Informations légales</h1>

        <nav aria-label="Sur cette page" className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
          {Object.entries(LEGAL_ROUTES).map(([key, label]) => (
            <a
              key={key}
              href={`#/${key}`}
              className="inline-flex min-h-11 items-center font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-white/80 underline-offset-8 hover:text-white hover:underline"
            >
              {label}
            </a>
          ))}
        </nav>

        {Object.entries(LEGAL_ROUTES).map(([key, label]) => {
          const Page = PAGES[key];
          return (
            <section
              key={key}
              id={`sec-${key}`}
              tabIndex={-1}
              aria-labelledby={`h-${key}`}
              className="mt-16 scroll-mt-8 border-t border-white/20 pt-10 outline-none"
            >
              <h2 id={`h-${key}`} className="font-title text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] md:text-4xl">
                {label}
              </h2>
              <Page />
            </section>
          );
        })}

        <p className="mt-16 text-sm text-white/70">Dernière mise à jour : {site.lastUpdated}</p>
      </main>
    </div>
  );
}
