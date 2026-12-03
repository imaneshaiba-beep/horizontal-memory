import { useEffect, useState } from "react";
import Backdrop from "@/components/Backdrop.jsx";
import { useDialog } from "@/hooks.js";
import { addEntry, preparePhoto } from "@/storage.js";

export default function EntryForm({ onClose, onAdd }) {
  const ref = useDialog(onClose);
  const today = new Date().toISOString().slice(0, 10);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [date, setDate] = useState(today);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pick = (next) => {
    if (!next) return;
    setError("");
    setFile(next);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const clean = text.trim().slice(0, 160);
    if (!file) return setError("Choisis une photo.");
    if (!clean) return setError("Écris au moins quelques mots.");
    setBusy(true);
    let photo;
    try {
      photo = await preparePhoto(file);
    } catch {
      setBusy(false);
      return setError("Ce fichier ne peut pas être lu. Essaie une photo JPEG, PNG ou WebP.");
    }
    try {
      onAdd(await addEntry({ date, text: clean, photo }));
    } catch {
      setBusy(false);
      setError("Impossible d'enregistrer : le stockage du navigateur est plein ou bloqué.");
    }
  };

  const field =
    "w-full border-0 border-b-2 border-white/45 bg-transparent px-0 py-2.5 font-sans text-lg font-medium text-white placeholder:text-white/60 outline-none transition focus:border-white";
  const label = "mb-2 block font-sans text-[10px] font-bold uppercase tracking-[0.25em] text-white/80";

  return (
    <Backdrop onClose={onClose} align="center">
      <form
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-title"
        onSubmit={submit}
        className="rise flex max-h-full w-full max-w-md flex-col gap-5 overflow-y-auto bg-black p-6 outline outline-1 outline-white/25 md:p-8"
      >
        <h2 id="form-title" className="font-title text-[2rem] font-black uppercase leading-[0.95] tracking-[-0.03em]">
          Nouveau
          <br />
          souvenir
        </h2>
        <div>
          <span aria-hidden className={label}>
            Photo
          </span>
          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pick(e.dataTransfer.files?.[0]);
            }}
            className="relative flex h-32 shrink-0 cursor-pointer items-center justify-center overflow-hidden border-2 border-dashed border-white/45 transition-colors hover:border-white focus-within:border-white focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-white"
          >
            <input
              type="file"
              accept="image/*"
              data-autofocus
              className="sr-only"
              aria-label="Photo"
              aria-describedby={error ? "f-error" : undefined}
              onChange={(e) => pick(e.target.files?.[0])}
            />
            {preview && <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            <span className="relative bg-black/70 px-4 py-2 text-center font-sans text-[11px] font-extrabold uppercase tracking-[0.22em]">
              {file ? "Changer de photo" : "Choisir une photo"}
            </span>
          </label>
        </div>
        <div>
          <label className={label} htmlFor="f-date">
            Date
          </label>
          <input
            id="f-date"
            type="date"
            required
            className={field}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ colorScheme: "dark" }}
          />
        </div>
        <div>
          <label className={label} htmlFor="f-text">
            Quelques mots
          </label>
          <textarea
            id="f-text"
            required
            maxLength={160}
            rows={3}
            className={`${field} resize-none`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ce dont tu veux te souvenir…"
            aria-describedby="f-count"
          />
          <p id="f-count" className="mt-1 text-right font-sans text-[10px] font-bold tracking-[0.15em] text-white/75">
            {text.length}/160
          </p>
        </div>
        <p className="font-sans text-[0.75rem] font-medium leading-relaxed text-white/75">
          Ta photo reste sur cet appareil, rien n'est envoyé.{" "}
          <a href="#/confidentialite" target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-white">
            Confidentialité<span className="sr-only"> (s'ouvre dans un nouvel onglet)</span>
          </a>
        </p>
        <p id="f-error" role="alert" className="font-sans text-[0.85rem] font-medium leading-relaxed text-[#ff8aa5]">
          {error}
        </p>
        <div className="flex items-center justify-between gap-4 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center font-sans text-[10px] font-bold uppercase tracking-[0.25em] text-white/80 hover:text-white"
          >
            Annuler
          </button>
          <button
            disabled={busy}
            className="min-h-11 bg-white px-7 py-3 font-sans text-[11px] font-extrabold uppercase tracking-[0.22em] text-black transition-colors hover:bg-black hover:text-white hover:outline hover:outline-1 hover:outline-white disabled:opacity-50"
          >
            {busy ? "Ajout…" : "Ajouter"}
          </button>
        </div>
      </form>
    </Backdrop>
  );
}
