import { parts } from "@/dates.js";

/** One tick per memory, placed by date. Decorative: the counter and the buttons carry the information. */
export default function TimeAxis({ entries, current }) {
  const times = entries.map((e) => parts(e.date).time);
  const first = times[0];
  const span = Math.max(times[times.length - 1] - first, 1);

  return (
    <div aria-hidden className="pointer-events-none absolute bottom-28 right-10 top-28 hidden w-px bg-white/25 lg:block">
      <span className="absolute -top-6 right-0 font-sans text-[10px] font-bold tracking-[0.2em] text-white/75">
        {new Date(first).getFullYear()}
      </span>
      {entries.map((e, i) => (
        <span
          key={e.id}
          className="absolute right-0 h-px transition-all duration-700 motion-reduce:transition-none"
          style={{
            top: `${((times[i] - first) / span) * 100}%`,
            width: i === current ? 34 : 9,
            height: i === current ? 3 : 1,
            background: i === current ? "#fff" : "rgba(255,255,255,.55)",
          }}
        />
      ))}
    </div>
  );
}
