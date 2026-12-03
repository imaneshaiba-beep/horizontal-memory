export const pad = (n, length = 2) => String(n).padStart(length, "0");

/** Display parts of an ISO day (`YYYY-MM-DD`), read at noon so time zones can never shift it. */
export const parts = (iso) => {
  const d = new Date(`${iso}T12:00:00`);
  return {
    day: d.getDate(),
    month: d.toLocaleDateString("fr-FR", { month: "long" }),
    long: d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }),
    year: d.getFullYear(),
    time: d.getTime(),
  };
};
