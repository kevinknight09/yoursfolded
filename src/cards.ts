import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";

export const cards = [
  {
    name: "Midnight Wishes",
    style: "Elegant",
    ink: "#1d3455",
    alt: "Golden fireworks over a navy skyline",
  },
  {
    name: "A Toast to You",
    style: "Playful",
    ink: "#a72c3c",
    alt: "Champagne coupes on blush pink",
  },
  {
    name: "Winter Haven",
    style: "Winter",
    ink: "#2f574a",
    alt: "A warm little cottage in the snow",
  },
  {
    name: "Festive Bloom",
    style: "Classic",
    ink: "#992f28",
    alt: "Cream numerals and flowers on scarlet",
  },
  {
    name: "Skating Together",
    style: "Winter",
    ink: "#285864",
    alt: "Two penguins skating on a frozen pond",
  },
  {
    name: "First Light",
    style: "Classic",
    ink: "#8f412e",
    alt: "Cranes in flight at sunrise",
  },
  {
    name: "The Golden Hour",
    style: "Elegant",
    ink: "#174e45",
    alt: "A gold clock at midnight on emerald",
  },
  {
    name: "Disco Darling",
    style: "Playful",
    ink: "#754729",
    alt: "Party cat under a mirror ball",
  },
  {
    name: "Kolkata Calling",
    style: "Bengali",
    ink: "#20504a",
    alt: "A Kolkata tram and yellow taxi beneath a Happy New Year greeting",
    art: "kolkata",
    wish: "Tea & friends",
  },
  {
    name: "Alpana",
    style: "Bengali",
    ink: "#992928",
    alt: "White alpana and a pair of fish on vermilion, welcoming 2027",
    art: "alpana",
    wish: "Home together",
  },
  {
    name: "River at Dawn",
    style: "Bengali",
    ink: "#1d5262",
    alt: "A country boat on a river in Bengal at sunrise with New Year wishes",
    art: "river",
    wish: "Winter sunshine",
  },
];
export const presets = [
  [
    "Warm wishes",
    "May the new year bring you quiet mornings, good company, and more reasons to smile than you can count. Happy 2027!",
  ],
  [
    "For a friend",
    "Here’s to more late-night talks, ridiculous inside jokes, and plans we finally get around to making. So glad I get another year of you.",
  ],
  [
    "For family",
    "Wherever this year takes us, my favorite place will always be around the table with you. Sending you all my love for 2027.",
  ],
  [
    "With love",
    "If I could pick one moment to start every year, it would be the one just before midnight, holding your hand. Happy New Year, my love.",
  ],
  [
    "A fresh start",
    "I hope you find the courage to try that thing you’ve been thinking about, and a few lovely surprises along the way. I’m cheering for you!",
  ],
  [
    "For a colleague",
    "Thank you for making this past year a pleasure. Wishing you a wonderful 2027 filled with good health, new opportunities, and time for what you love.",
  ],
  [
    "Short & sweet",
    "Good luck, good health, and good people by your side. Happy New Year!",
  ],
  [
    "A little humor",
    "May your coffee stay hot, your group chats stay manageable, and your resolutions last at least until February. Cheers to 2027!",
  ],
  [
    "Winter sunshine",
    "May the new year feel like winter sunshine on your face. Wishing you peaceful mornings, good health and a home full of laughter.",
  ],
  [
    "Tea & friends",
    "This year, let’s turn “we should meet soon” into tea in clay cups and an afternoon of talking until the streetlights come on. Happy New Year, my friend!",
  ],
  [
    "Home together",
    "Here’s to a house full of familiar voices, one more chair at the table and plenty of time together. Sending everyone at home my love for 2027.",
  ],
  [
    "With gratitude",
    "Thank you for the kindness and wisdom you’ve shared with me. Wishing you and your family good health, peace and happiness in 2027.",
  ],
];
export function defaultWish(id: number) {
  const wish = cards[id].wish;
  return Math.max(
    0,
    presets.findIndex(([label]) => label === wish),
  );
}
export type Note = {
  id: number;
  to: string;
  body: string;
  from: string;
  font: number;
};
export const fonts = ["Classic", "Script", "Modern"];
export const cover = (id: number, small = false) =>
  "./art/" + (cards[id].art ?? id) + (small ? "-thumb" : "") + ".webp";
export const blank = (id = 0): Note => ({
  id,
  to: "",
  body: presets[defaultWish(id)][1],
  from: "",
  font: 0,
});
export function linkFor(n: Note) {
  const payload = JSON.stringify([n.id, n.to, n.body, n.from, n.font]);
  const encoded = btoa(String.fromCharCode(...deflateSync(strToU8(payload))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  return location.href.split("#")[0] + "#card=" + encoded;
}

export function readCard(hash: string): Note | null {
  try {
    const data = hash.slice(6);
    if (!hash.startsWith("#card=") || data.length > 3500) return null;
    const bytes = Uint8Array.from(
      atob(data.replaceAll("-", "+").replaceAll("_", "/")),
      (c) => c.charCodeAt(0),
    );
    const [id, to, body, from, font] = JSON.parse(
      strFromU8(inflateSync(bytes, { out: new Uint8Array(4096) })),
    );
    if (
      !Number.isInteger(id) ||
      !cards[id] ||
      !Number.isInteger(font) ||
      !fonts[font] ||
      typeof to !== "string" ||
      typeof body !== "string" ||
      typeof from !== "string" ||
      !body.trim() ||
      body.length > 400 ||
      to.length > 40 ||
      from.length > 40
    )
      return null;
    return { id, to, body, from, font };
  } catch {
    return null;
  }
}
