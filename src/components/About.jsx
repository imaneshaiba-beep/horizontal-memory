import Backdrop from "@/components/Backdrop.jsx";
import { useDialog } from "@/hooks.js";
import site from "@/site.config.js";

export default function About({ onClose }) {
  const ref = useDialog(onClose);
  return (
    <Backdrop onClose={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        className="rise max-h-full w-[min(23rem,100%)] overflow-y-auto bg-black p-6 text-white outline outline-1 outline-white/25"
      >
        <h2 id="about-title" lang="en" translate="no" className="font-title text-xl font-black uppercase leading-[0.88] tracking-[-0.02em]">
          Horizontal
          <br />
          Memory
        </h2>
        <p className="mt-4 font-sans text-[1.05rem] font-bold leading-[1.2] tracking-[-0.01em]">{site.tagline}</p>
        <p className="mt-3 font-sans text-[0.85rem] font-medium leading-relaxed text-white/80">
          Une photo, une date, quelques mots : chaque souvenir est une lumière dans le noir. Défile pour avancer dans l'année, remonte pour
          retrouver ce qui s'est effacé.
        </p>
        <ul className="mt-4 space-y-1.5 font-sans text-[10px] font-bold uppercase tracking-[0.2em] text-white/75">
          <li>↓ Défile : janvier → décembre</li>
          <li>☝ « Main » : pointe l'index, monte ou descends</li>
          <li>+ Ajoute le tien</li>
          <li>Il reste sur cet appareil</li>
        </ul>
        <a
          href="#/informations"
          className="mt-5 inline-flex min-h-8 items-center border-t border-white/20 pt-3 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80 hover:text-white"
        >
          Informations légales →
        </a>
        <button
          onClick={onClose}
          data-autofocus
          className="mt-3 inline-flex min-h-11 items-center border-b border-white/70 font-sans text-[11px] font-extrabold uppercase tracking-[0.22em] hover:border-white"
        >
          Fermer
        </button>
      </div>
    </Backdrop>
  );
}
