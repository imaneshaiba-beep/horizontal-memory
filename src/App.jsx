import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Loader from "@/components/Loader.jsx";
import LegalPage, { isLegalRoute } from "@/components/LegalPage.jsx";
import About from "@/components/About.jsx";
import EntryForm from "@/components/EntryForm.jsx";
import TimeAxis from "@/components/TimeAxis.jsx";
import useHandControl from "@/useHandControl.js";
import { pad, parts } from "@/dates.js";
import { DEMO_ENTRIES } from "./data.js";
import site from "./site.config.js";
import { cachedEntries, loadEntries, removeEntry } from "./storage.js";
import { useHashRoute, useReducedMotion, useWebGL } from "./hooks.js";

// The WebGL bundle (three.js) is loaded on demand, so the legal pages stay tiny.
const MemoryReel = lazy(() => import("@/components/MemoryReel.jsx").then((m) => ({ default: m.MemoryReel })));

// Survives navigation to the legal pages and back (the page itself never reloads).
const session = { booted: false, focus: 0 };

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

/** Top-level router: hash routes for the legal pages, the experience otherwise. */
export default function App() {
  const route = useHashRoute();
  if (isLegalRoute(route)) return <LegalPage route={route} />;
  return <Experience />;
}

function Experience() {
  const reduced = useReducedMotion();
  const webgl = useWebGL();

  const [userEntries, setUserEntries] = useState(() => cachedEntries() ?? []);
  const [focus, setFocus] = useState(session.focus);
  const [formOpen, setFormOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [booted, setBooted] = useState(session.booted);
  const bootSources = useRef(null);
  const reelApi = useRef(null);
  const justAdded = useRef(null);

  useEffect(() => {
    document.title = `${site.name} — ${site.tagline}`;
  }, []);

  useEffect(() => {
    loadEntries().then(setUserEntries);
  }, []);

  // Demo + user entries, January first.
  const entries = useMemo(() => [...DEMO_ENTRIES, ...userEntries].sort((a, b) => a.date.localeCompare(b.date)), [userEntries]);
  const items = useMemo(() => entries.map((e) => ({ src: e.src, focus: e.focus })), [entries]);

  const last = entries.length - 1;
  const idx = clamp(focus, 0, last);
  const current = entries[idx];
  const cur = current ? parts(current.date) : null;
  const isUser = current && userEntries.some((e) => e.id === current.id);

  if (bootSources.current === null) bootSources.current = entries.map((e) => e.src);
  const onFocusChange = useCallback((i) => {
    session.focus = i;
    setFocus(i);
  }, []);

  const erase = async (entry) => {
    try {
      await removeEntry(entry.id);
    } catch {
      return; // storage refused: keep the memory on screen rather than pretend it is gone
    }
    setUserEntries((list) => list.filter((e) => e.id !== entry.id));
    URL.revokeObjectURL(entry.src);
  };

  const dialogOpen = formOpen || aboutOpen;

  // After adding a memory, go to it (it is sorted into its date, so its position can differ from the old one).
  useEffect(() => {
    if (!justAdded.current) return;
    const i = entries.findIndex((e) => e.id === justAdded.current);
    if (i < 0) return;
    justAdded.current = null;
    if (reelApi.current) reelApi.current.goTo(i);
    else onFocusChange(i);
  }, [entries, onFocusChange]);

  // One way to move for everything: keyboard, buttons and hand (wheel and drag live inside the reel).
  const step = useCallback(
    (amount) => {
      if (reelApi.current) reelApi.current.step(amount);
      else onFocusChange(clamp(session.focus + amount, 0, last));
    },
    [last, onFocusChange],
  );

  const handRemainder = useRef(0);
  const hand = useHandControl((slides) => {
    if (reelApi.current) return reelApi.current.step(slides);
    handRemainder.current += slides; // no WebGL: move one memory at a time
    if (Math.abs(handRemainder.current) >= 0.6) {
      step(Math.sign(handRemainder.current));
      handRemainder.current = 0;
    }
  });

  useEffect(() => {
    const onKey = (e) => {
      if (dialogOpen || !booted || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const map = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, Home: -last, End: last };
      if (e.key in map) {
        e.preventDefault();
        step(map[e.key]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialogOpen, booted, last, step]);

  // Screen readers: announce each memory as it becomes current.
  const announcement =
    booted && current ? `Souvenir ${idx + 1} sur ${entries.length}. ${cur.long}. ${current.alt ?? ""} ${current.text}` : "";

  const ghost =
    "font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-white/80 transition-colors hover:text-white focus-visible:text-white";

  return (
    <div className="h-app relative w-full overflow-hidden bg-black text-white">
      <a href="#contenu" className="skip-link">
        Aller au contenu
      </a>

      <div className="absolute inset-0" inert={dialogOpen || !booted ? true : undefined}>
        <main id="contenu" tabIndex={-1} className="absolute inset-0 outline-none">
          <h1 className="sr-only">
            {site.name} — {site.tagline}
          </h1>

          {webgl ? (
            <Suspense fallback={null}>
              <MemoryReel
                items={items}
                className="absolute inset-0 h-full"
                smoothing={0.085}
                grain={0.05}
                calm={reduced}
                fallback={current && <img src={current.src} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                apiRef={reelApi}
                onFocusChange={onFocusChange}
                initialProgress={session.focus}
              />
            </Suspense>
          ) : (
            // No WebGL: the same memories as plain images.
            current && <img key={current.src} src={current.src} alt="" className="rise absolute inset-0 h-full w-full object-cover" />
          )}

          {/* Legibility veils over the full-bleed photograph */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-black/60 to-transparent" />

          {/* Announced to screen readers only */}
          <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {announcement}
          </p>

          {/* The memory on screen: date numeral, month, caption — one column that grows from the bottom */}
          {current && (
            <section
              aria-label="Souvenir affiché"
              className="pointer-events-none absolute bottom-[7.75rem] left-5 right-20 md:bottom-12 md:left-8 md:right-auto md:w-[26rem] 2xl:w-[32rem]"
            >
              <div key={current.id} className="rise">
                <p
                  aria-hidden
                  className="font-display text-[clamp(3.25rem,13vh,5.5rem)] font-black leading-[0.82] tracking-[-0.05em] tabular-nums md:text-[15vh]"
                >
                  {pad(cur.day)}
                </p>
                <p className="mt-3 font-sans text-[0.78rem] font-extrabold uppercase tracking-[0.2em] md:mt-5 md:text-[1.4rem] md:tracking-[-0.01em] 2xl:text-[1.8rem]">
                  <time dateTime={current.date}>
                    {cur.month} <span className="text-[0.7rem] font-bold tracking-[0.25em] text-white/75 md:text-[0.8rem]">{cur.year}</span>
                  </time>
                </p>
                <p className="mt-2 max-w-[22rem] font-sans text-[0.98rem] font-medium leading-[1.3] tracking-[-0.015em] text-white/95 md:mt-4 md:text-[1.2rem] 2xl:max-w-[28rem] 2xl:text-[1.5rem]">
                  {current.text}
                </p>
              </div>
              {isUser && (
                <button onClick={() => erase(current)} className={`pointer-events-auto mt-3 inline-flex min-h-11 items-center ${ghost}`}>
                  × Effacer ce souvenir
                </button>
              )}
            </section>
          )}
        </main>

        {/* Title + counter */}
        <header className="pointer-events-none absolute inset-x-5 top-[max(1.25rem,env(safe-area-inset-top))] flex items-start justify-between md:inset-x-10 md:top-8">
          <p
            lang="en"
            translate="no"
            className="font-title text-[1.2rem] font-black uppercase leading-[0.88] tracking-[-0.02em] md:text-[1.9rem] 2xl:text-[2.5rem]"
            aria-hidden
          >
            Horizontal
            <br />
            Memory
          </p>
          <p className="text-right font-sans text-[1.2rem] font-black leading-none tracking-[-0.02em] tabular-nums md:text-[1.9rem] 2xl:text-[2.5rem]">
            <span className="sr-only">Souvenir </span>
            {pad(idx + 1)}
            <span className="ml-1 align-top font-sans text-[10px] font-bold tracking-[0.2em] text-white/75">
              <span aria-hidden>/</span>
              <span className="sr-only"> sur </span>
              {pad(entries.length)}
            </span>
          </p>
        </header>

        <TimeAxis entries={entries} current={idx} />

        {/* Previous / next: the non-gesture alternative to wheel, drag and arrow keys */}
        <nav
          aria-label="Parcourir les souvenirs"
          className="absolute right-3 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-2 lg:bottom-12 lg:left-1/2 lg:right-auto lg:top-auto lg:-translate-x-1/2 lg:translate-y-0 lg:flex-row lg:gap-2"
        >
          {[
            { label: "Souvenir précédent", glyph: "↑", text: "Précédent", dir: -1, off: idx === 0 },
            { label: "Souvenir suivant", glyph: "↓", text: "Suivant", dir: 1, off: idx === last },
          ].map((b) => (
            <button
              key={b.dir}
              aria-label={b.label}
              disabled={b.off}
              onClick={() => step(b.dir)}
              className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-white/60 bg-black/45 font-sans text-[10px] font-bold uppercase tracking-[0.22em] text-white transition-colors hover:bg-white hover:text-black disabled:opacity-35 disabled:hover:bg-black/45 disabled:hover:text-white lg:rounded-none lg:border-0 lg:bg-transparent lg:px-4 lg:hover:bg-transparent lg:hover:underline lg:hover:underline-offset-[10px] lg:disabled:hover:no-underline"
            >
              <span aria-hidden className="text-base leading-none lg:text-[10px]">
                {b.glyph}
              </span>
              <span aria-hidden className="hidden lg:inline">
                {b.text}
              </span>
            </button>
          ))}
        </nav>

        {/* Actions */}
        <div className="absolute bottom-[3.75rem] left-5 flex items-center gap-6 md:bottom-12 md:left-auto md:right-10">
          <button onClick={() => setAboutOpen(true)} aria-haspopup="dialog" className={`inline-flex min-h-11 items-center ${ghost}`}>
            À propos
          </button>
          {hand.supported && (
            <button
              role="switch"
              aria-checked={hand.status === "on"}
              aria-label="Navigation à la main avec la caméra"
              disabled={hand.status === "loading"}
              onClick={hand.toggle}
              className={`inline-flex min-h-11 items-center border-b-2 ${ghost} ${
                hand.status === "on" ? "border-white text-white" : "border-transparent"
              } disabled:opacity-60`}
            >
              {hand.status === "loading" ? "Main…" : "Main"}
            </button>
          )}
          <button
            onClick={() => setFormOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex min-h-11 items-center border-b border-white/70 font-sans text-[11px] font-extrabold uppercase tracking-[0.22em] text-white transition-colors hover:border-white"
          >
            + Ajouter
          </button>
        </div>

        {/* A short, quiet message only when the camera could not be used */}
        <p
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute bottom-[1.9rem] left-5 right-5 text-center font-sans text-[11px] font-semibold tracking-[0.04em] text-white/85 md:bottom-[5.4rem] md:left-auto md:right-10 md:max-w-xs md:text-right"
        >
          {hand.note}
        </p>

        {/* One quiet, always-available link to everything legal */}
        <footer className="absolute inset-x-0 bottom-[max(0.2rem,env(safe-area-inset-bottom))] flex justify-center px-4">
          <a
            href="#/informations"
            className="inline-flex min-h-7 items-center font-sans text-[10px] font-medium uppercase tracking-[0.14em] text-white/80 transition-colors hover:text-white focus-visible:text-white"
          >
            Informations légales
          </a>
        </footer>
      </div>

      {aboutOpen && <About onClose={() => setAboutOpen(false)} />}
      {formOpen && (
        <EntryForm
          onClose={() => setFormOpen(false)}
          onAdd={(entry) => {
            justAdded.current = entry.id;
            setUserEntries((list) => [...list.filter((e) => e.id !== entry.id), entry]);
            setFormOpen(false);
          }}
        />
      )}

      {!booted && (
        <Loader
          sources={bootSources.current}
          onDone={() => {
            session.booted = true;
            setBooted(true);
          }}
        />
      )}
    </div>
  );
}
