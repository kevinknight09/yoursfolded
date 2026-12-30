import { cards, cover, type Note } from "./cards";

const families = [
  '"Lora Variable", "Noto Serif Bengali Variable", Georgia, serif',
  'Parisienne, Galada, "Noto Serif Bengali Variable", cursive',
  '"DM Sans Variable", "Noto Sans Bengali Variable", sans-serif',
];
const unit =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

export async function loadLettering() {
  await Promise.all(
    families.map((font) =>
      document.fonts.load("55px " + font, "Yours, Folded শুভেচ্ছা ২০২৭"),
    ),
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string) {
  const lines: string[] = [];
  const paragraphs = text
    .trim()
    .replace(/\n{3,}/g, "\n\n")
    .split("\n");
  // Keep pasted poems legible even when they include hundreds of hard returns.
  if (paragraphs.length > 18)
    paragraphs.splice(17, Infinity, paragraphs.slice(17).join(" "));
  for (const paragraph of paragraphs) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/)) {
      const next = line ? line + " " + word : word;
      if (ctx.measureText(next).width <= 952) {
        line = next;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      const chars = unit
        ? Array.from(unit.segment(word), (s) => s.segment)
        : Array.from(word);
      for (const segment of chars) {
        if (ctx.measureText(line + segment).width > 952 && line) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    lines.push(line);
  }
  return lines;
}
export function inside(canvas: HTMLCanvasElement, n: Note) {
  const c = canvas.getContext("2d")!;
  canvas.width = 1200;
  canvas.height = 1500;
  const ink = cards[n.id].ink;
  c.fillStyle = "#fffaf0";
  c.fillRect(0, 0, 1200, 1500);
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.strokeRect(40, 40, 1120, 1420);
  c.strokeStyle = "#bd924e";
  c.lineWidth = 2;
  c.strokeRect(52, 52, 1096, 1396);
  function star(x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    c.fillStyle = "#bd924e";
    c.beginPath();
    c.moveTo(0, -r);
    for (let i = 0; i < 4; i++) {
      c.quadraticCurveTo(0, 0, r, 0);
      c.rotate(Math.PI / 2);
    }
    c.fill();
    c.restore();
  }
  for (const y of [150, 1350]) {
    star(600, y, 40);
    star(538, y, 19);
    star(662, y, 19);
    c.beginPath();
    c.moveTo(390, y);
    c.lineTo(495, y);
    c.moveTo(705, y);
    c.lineTo(810, y);
    c.stroke();
  }
  const parts = [n.to, n.body, n.from];
  function layout(size: number) {
    return parts.map((text, i) => {
      const fs = i === 1 ? size : Math.min(88, size * 1.18);
      const font = fs + "px " + families[n.font];
      c.font = font;
      const lines = text.trim() ? wrap(c, text) : [];
      const height =
        fs * (/[\u0980-\u09ff]/.test(text) ? 1.58 : n.font === 1 ? 1.39 : 1.48);
      return { font, lines, height, total: lines.length * height };
    });
  }
  let size = [64, 79, 62][n.font],
    blocks,
    total;
  do {
    blocks = layout(size);
    total =
      blocks.reduce((sum, b) => sum + b.total, 0) +
      [blocks[0], blocks[2]].filter((b) => b.total).length * 54;
    size -= 2;
  } while (total > 1050 && size > 7);
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let y = 750 - total / 2;
  for (const [i, b] of blocks.entries()) {
    c.font = b.font;
    if (i === 2 && b.total) y += 54;
    for (const line of b.lines) {
      c.fillText(line, 600, y + b.height / 2, 960);
      y += b.height;
    }
    if (i === 0 && b.total) y += 54;
  }
  canvas.setAttribute("aria-label", parts.filter(Boolean).join("\n"));
}

export async function pdfFor(n: Note, paper: string) {
  const [{ PDFDocument, PageSizes, degrees, rgb }] = await Promise.all([
    import("pdf-lib"),
    loadLettering(),
  ]);
  const doc = await PDFDocument.create();
  doc.setTitle("Yours, Folded • " + cards[n.id].name);
  const page = doc.addPage(
    paper === "Letter" ? PageSizes.Letter : PageSizes.A4,
  );
  const { width, height } = page.getSize();
  const midX = width / 2,
    midY = height / 2;
  const w = Math.min(midX - 38, (midY - 38) * 0.8),
    h = w * 1.25;
  const side = (midX - w) / 2,
    top = (midY - h) / 2;
  const canvas = document.createElement("canvas");
  inside(canvas, n);
  const message = await doc.embedJpg(canvas.toDataURL("image/jpeg", 0.96));
  // After the first fold, the upper left panel is the inside right, upside down.
  page.drawImage(message, {
    x: midX - side,
    y: height - top,
    width: w,
    height: h,
    rotate: degrees(180),
  });
  const stamp = new Image();
  stamp.src = "./postmark.svg";
  await stamp.decode();
  const mark = document.createElement("canvas");
  mark.width = 840;
  mark.height = 500;
  mark.getContext("2d")!.drawImage(stamp, 0, 0, 840, 500);
  const seal = await doc.embedPng(mark.toDataURL());
  const sw = w * 0.48,
    sh = (sw * 500) / 840;
  page.drawImage(seal, {
    x: 1.5 * midX + sw / 2,
    y: 1.5 * midY + sh / 2,
    width: sw,
    height: sh,
    rotate: degrees(180),
  });
  const img = new Image();
  img.src = cover(n.id);
  await img.decode();
  canvas.getContext("2d")!.drawImage(img, 0, 0, 1200, 1500);
  const front = await doc.embedJpg(canvas.toDataURL("image/jpeg", 0.97));
  page.drawImage(front, { x: midX + side, y: top, width: w, height: h });
  const color = rgb(0.63, 0.56, 0.48);
  for (const [x, y, dx, dy] of [
    [midX, 10, 0, 9],
    [midX, height - 10, 0, -9],
    [10, midY, 9, 0],
    [width - 10, midY, -9, 0],
  ]) {
    page.drawLine({
      start: { x, y },
      end: { x: x + dx, y: y + dy },
      color,
      thickness: 0.6,
    });
  }
  const data = await doc.save();
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(data)], { type: "application/pdf" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    "Yours-Folded-" + cards[n.id].name.replaceAll(" ", "-") + "-" + paper + ".pdf";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
