import { useEffect, useRef, useState } from "react";

const MIN_MS = 3000; // never flash by: the ritual needs its time
const LEAVE_MS = 1100;
const GIVE_UP_MS = 12000; // a very slow connection must never keep the visitor out
const TEXT_OUT_MS = 320;

const LINES = ["Un journal qui s'efface.", "Une photo, une date, quelques mots.", "Défile vers le bas : de janvier à décembre."];

const pad = (n, l = 2) => String(n).padStart(l, "0");
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Loading ritual: the first photograph is developed in the dark. As the real loading progresses it
 * comes out of black and blur; the counter sits where the day numeral will appear; at 100% the
 * loader dissolves into the very same picture, so there is no cut between loading and the site.
 */
export default function Loader({ sources, onDone }) {
  const [shown, setShown] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [leaving, setLeaving] = useState(false);

  const list = useRef(sources);
  const real = useRef(0);
  const fontsOk = useRef(false);
  const done = useRef(false);
  const finish = useRef(onDone);
  finish.current = onDone; // always the latest callback, without restarting the loading effect

  // Real progress: every photograph, plus the fonts.
  useEffect(() => {
    const total = list.current.length || 1;
    let count = 0;
    const tick = () => {
      count += 1;
      real.current = count / total;
      setLoaded(count);
    };
    list.current.forEach((src) => {
      const img = new Image();
      img.onload = img.onerror = tick;
      img.src = src;
    });
    document.fonts?.ready.then(() => {
      fontsOk.current = true;
    });
  }, []);

  // Displayed progress eases toward the real one, never faster than the minimum duration allows.
  useEffect(() => {
    const t0 = performance.now();
    const fast = reduced();
    let raf;
    let last = t0;
    let value = 0;
    const loop = (now) => {
      const dt = Math.min((now - last) / 16.7, 3);
      last = now;
      const byTime = fast ? 1 : (now - t0) / MIN_MS;
      const gaveUp = now - t0 > GIVE_UP_MS;
      let target = gaveUp ? 1 : Math.min(real.current, byTime);
      if (!fontsOk.current && !gaveUp) target = Math.min(target, 0.96);
      value += (target - value) * Math.min(0.09 * dt, 1);
      setShown(value);
      if (value > 0.997 && (gaveUp || (real.current >= 1 && fontsOk.current)) && byTime >= 1 && !done.current) {
        done.current = true;
        setShown(1);
        setLeaving(true);
        setTimeout(() => finish.current(), fast ? 0 : LEAVE_MS + 80);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pct = Math.round(shown * 100);
  const total = list.current.length;
  const hero = list.current[0]; // the memory the site opens on (January)
  const ease = Math.pow(shown, 1.7);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Chargement ${pct}%`}
      className="absolute inset-0 z-50"
      style={{ pointerEvents: leaving ? "none" : "auto" }}
    >
      {/* Same tone curve as the WebGL reel (it writes texture values without gamma encoding),
          so the photograph does not jump in brightness when the loader hands over. */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <filter id="reel-tone" colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="gamma" amplitude="1" exponent="2.2" offset="0" />
            <feFuncG type="gamma" amplitude="1" exponent="2.2" offset="0" />
            <feFuncB type="gamma" amplitude="1" exponent="2.2" offset="0" />
          </feComponentTransfer>
        </filter>
      </svg>

      {/* layer 1: the photograph itself — fades last, after the text is gone */}
      <div
        className="absolute inset-0 overflow-hidden bg-black"
        style={{
          opacity: leaving ? 0 : 1,
          transition: `opacity ${LEAVE_MS - TEXT_OUT_MS}ms cubic-bezier(0.4, 0, 0.2, 1) ${TEXT_OUT_MS}ms`,
        }}
      >
        {hero && (
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url(${hero})`,
              filter: `url(#reel-tone) brightness(${(0.02 + ease * 0.98).toFixed(3)}) blur(${((1 - ease) * 26).toFixed(1)}px) saturate(${(0.5 + shown * 0.72).toFixed(2)})`,
              transform: `scale(${(1.04 + (1 - shown) * 0.1).toFixed(3)})`,
            }}
          />
        )}
        {/* same veils as the site, so the hand-off is seamless */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-black/55 to-transparent" />
      </div>

      {/* layer 2: all the text — leaves first, so nothing is ever drawn twice over the site */}
      <div className="absolute inset-0 text-white" style={{ opacity: leaving ? 0 : 1, transition: `opacity ${TEXT_OUT_MS}ms ease-out` }}>
        <p
          lang="en"
          translate="no"
          className="absolute left-7 top-6 font-title text-[1.35rem] font-black uppercase leading-[0.88] tracking-[-0.02em] md:left-10 md:top-8 md:text-[1.9rem]"
        >
          Horizontal
          <br />
          Memory
        </p>
        <p className="absolute right-7 top-6 text-right font-sans text-[1.35rem] font-black leading-none tracking-[-0.02em] tabular-nums md:right-10 md:top-8 md:text-[1.9rem]">
          {pad(Math.min(loaded, total))}
          <span className="ml-1 align-top font-sans text-[10px] font-bold tracking-[0.2em] text-white/75">/{pad(total)}</span>
        </p>

        {/* the counter, exactly where the day numeral will be */}
        <div className="absolute bottom-[11.5rem] left-5 md:bottom-[12.5rem] md:left-8">
          <span className="block font-display text-[10vh] font-black leading-[0.82] tracking-[-0.05em] tabular-nums md:text-[15vh]">
            {pad(pct, 3)}
          </span>
        </div>

        {/* what this place is, in three breaths, where the caption will be */}
        <div className="absolute bottom-9 left-7 max-w-[22rem] md:bottom-12 md:left-10">
          {LINES.map((line, i) => (
            <p
              key={line}
              className="rise font-sans text-[1.05rem] font-medium leading-[1.3] tracking-[-0.015em] text-white/90 md:text-[1.2rem]"
              style={{ animationDelay: `${0.4 + i * 0.8}s` }}
            >
              {line}
            </p>
          ))}
        </div>
        <p className="absolute bottom-8 right-7 text-right font-sans text-[10px] font-bold uppercase leading-relaxed tracking-[0.28em] text-white/75 md:bottom-10 md:right-10">
          Développement
          <br />
          des souvenirs
        </p>

        {/* a single hairline of progress */}
        <i className="absolute bottom-0 left-0 block h-[2px] w-full origin-left bg-white" style={{ transform: `scaleX(${shown})` }} />
      </div>
    </div>
  );
}
