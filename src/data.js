// Demo entries — oldest first (January) to newest (December).
// Photographs: Unsplash (Unsplash License), stored in /public/photos and served as WebP.
// `focus` = [x, y] focal point (0–1) kept in frame when the screen is cropped, e.g. on portrait phones.
// `text` is the poetic caption shown on screen; `alt` is the description read by screen readers.
const p = (n) => `${import.meta.env.BASE_URL}photos/${String(n).padStart(2, "0")}.webp`;

export const DEMO_ENTRIES = [
  {
    id: "d1",
    src: p(1),
    date: "2026-01-09",
    focus: [0.55, 0.78],
    text: "Il est resté assis dans le noir, et la lumière a dessiné autour de lui.",
    alt: "Un homme assis au centre d'un espace industriel sombre, entouré de longs traits de lumière blancs et roses peints en pose longue.",
  },
  {
    id: "d2",
    src: p(2),
    date: "2026-02-14",
    text: "Le plateau était prêt, l'équipe dans le bleu. On a tourné jusqu'à l'aube.",
    alt: "Silhouettes d'une équipe de tournage dans une brume bleue : un cadreur tient sa caméra face à un projecteur.",
  },
  {
    id: "d3",
    src: p(3),
    date: "2026-03-02",
    text: "Des chiffres de néon au plafond d'un couloir. On a compté nos années sans les finir.",
    alt: "Un couloir bleu dont le plafond est parcouru de tubes de néon blancs qui dessinent des chiffres et des lignes.",
  },
  {
    id: "d4",
    src: p(4),
    date: "2026-03-27",
    text: "Rouge d'un côté, bleu de l'autre. Elle regardait déjà ailleurs.",
    alt: "Portrait d'une femme aux lunettes transparentes, le regard levé, éclairée de bleu d'un côté et de rouge de l'autre.",
  },
  {
    id: "d5",
    src: p(5),
    date: "2026-04-18",
    text: "Quatre danseurs sur la scène noire. Le silence valait un applaudissement.",
    alt: "Photographie en noir et blanc : cinq danseurs saisis en plein mouvement sur une scène sombre.",
  },
  {
    id: "d6",
    src: p(6),
    date: "2026-05-11",
    text: "Une danse prise en plein mouvement, avant qu'elle ne devienne un souvenir.",
    alt: "Flou de mouvement violet, rose et orange : une silhouette en rotation, saisie en pose longue.",
  },
  {
    id: "d7",
    src: p(7),
    date: "2026-06-06",
    text: "Le projecteur a tout noyé de couleurs. Il a filmé quand même.",
    alt: "Silhouette d'un cadreur et de sa caméra devant un projecteur dont les rayons bleus, roses et rouges partent en éventail.",
  },
  {
    id: "d8",
    src: p(8),
    date: "2026-07-20",
    text: "Derrière la vitre verte, un visage en train de se dissoudre.",
    alt: "Portrait d'une femme derrière une vitre, avec une lumière turquoise à gauche et jaune à droite.",
  },
  {
    id: "d9",
    src: p(9),
    date: "2026-08-15",
    text: "Deux silhouettes qui filent dans la lumière des vitrines. On ne les a jamais rattrapées.",
    alt: "Photographie en noir et blanc, floue de mouvement : deux silhouettes passent devant des vitrines éclairées.",
  },
  {
    id: "d10",
    src: p(10),
    date: "2026-09-03",
    text: "Un visage dans le noir, une seule lumière. Il savait où la poser.",
    alt: "Portrait d'un homme barbu au visage levé, éclairé par une seule source de lumière sur fond noir.",
  },
  {
    id: "d11",
    src: p(11),
    date: "2026-10-09",
    focus: [0.6, 0.4],
    text: "Il a dansé masqué jusqu'à minuit. Personne n'a su qui c'était.",
    alt: "Danseur au masque rouge de démon, à la perruque blanche et au kimono, bras levés lors d'une fête nocturne.",
  },
  {
    id: "d12",
    src: p(12),
    date: "2026-10-29",
    text: "Ils dansaient plus vite que l'obturateur. Il ne reste que les traces.",
    alt: "Danseurs flous dans une pièce baignée d'orange, laissant des traînées de mouvement rouges et jaunes.",
  },
  {
    id: "d13",
    src: p(13),
    date: "2026-11-17",
    text: "Le plateau en orange, la caméra qui tourne. Ceci n'est pas une répétition.",
    alt: "Plateau de tournage orangé : un cadreur filme de dos pendant qu'un technicien tient une barre lumineuse.",
  },
  {
    id: "d14",
    src: p(14),
    date: "2026-12-01",
    text: "Casquette, sourire, néon orange. Aujourd'hui, tout est encore allumé.",
    alt: "Portrait d'un homme à casquette et lunettes qui sourit près d'un néon orange, dans une ambiance rouge.",
  },
];
