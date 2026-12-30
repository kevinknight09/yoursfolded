// Render the English typography once, so the gallery, recipient and print use identical artwork.
import { chromium } from "playwright-core";
import sharp from "sharp";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: process.env.TEST_BROWSER || "chrome",
});
try {
  const page = await browser.newPage();
  const fontData = await Promise.all(
    [
      "@fontsource/parisienne/files/parisienne-latin-400-normal.woff2",
      "@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2",
    ].map((file) => readFile("node_modules/" + file, "base64")),
  );
  await page.setContent(`<!doctype html><html lang="en"><style>
 @font-face{font-family:Parisienne;src:url(data:font/woff2;base64,${fontData[0]})}
 @font-face{font-family:Playfair;src:url(data:font/woff2;base64,${fontData[1]});font-weight:100 900}
 </style><canvas width="2244" height="2804"></canvas></html>`);
  for (const design of ["kolkata", "alpana", "river"]) {
    const lettering = await page.evaluate(async (name) => {
      await Promise.all([
        document.fonts.load("120px Parisienne", "New Year"),
        document.fonts.load("600 120px Playfair", "New Year"),
      ]);
      const canvas = document.querySelector("canvas"),
        c = canvas.getContext("2d");
      c.reset();
      c.scale(2, 2);
      c.textAlign = "center";
      function line(s, font, y, color, maxWidth = 870) {
        c.font = font;
        c.fillStyle = color;
        const m = c.measureText(s);
        c.fillText(
          s,
          561,
          y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
          maxWidth,
        );
      }
      function ornament(y, color, space) {
        c.strokeStyle = c.fillStyle = color;
        c.lineWidth = 2;
        for (const dir of [1, -1]) {
          c.save();
          c.translate(561 + dir * space, y);
          c.scale(dir, 1);
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(90, 0);
          c.stroke();
          c.beginPath();
          c.moveTo(107, -12);
          c.quadraticCurveTo(107, 0, 119, 0);
          c.quadraticCurveTo(107, 0, 107, 12);
          c.quadraticCurveTo(107, 0, 95, 0);
          c.quadraticCurveTo(107, 0, 107, -12);
          c.fill();
          c.restore();
        }
      }
      if (name === "kolkata") {
        line("Happy", "166px Parisienne", 189, "#174738");
        line("New Year", "176px Parisienne", 395, "#973b21");
        line("2027", "600 80px Playfair", 555, "#174738");
        ornament(555, "#a05724", 145);
      } else if (name === "alpana") {
        line("Welcome", "162px Parisienne", 413, "#ffedc9");
        line("2027", "650 268px Playfair", 667, "#fff0d1", 765);
        ornament(846, "#ffdd92", 25);
        c.fillStyle = "#ffdd92";
        c.beginPath();
        c.arc(561, 846, 9, 0, Math.PI * 2);
        c.fill();
      } else {
        line("Happy", "500 110px Playfair", 187, "#9a4225");
        line("New Year", "168px Parisienne", 350, "#164956");
        line("2027", "500 72px Playfair", 519, "#164956");
        ornament(519, "#aa572b", 126);
      }
      return canvas.toDataURL();
    }, design);
    const overlay = await sharp(Buffer.from(lettering.split(",")[1], "base64"))
      .resize(1122, 1402)
      .png()
      .toBuffer();
    const final = await sharp("designs/" + design + ".png")
      .resize(1122, 1402)
      .composite([{ input: overlay }])
      .png()
      .toBuffer();
    await sharp(final)
      .webp({ quality: 96 })
      .toFile("public/art/" + design + ".webp");
    await sharp(final)
      .resize(592)
      .webp({ quality: 89 })
      .toFile("public/art/" + design + "-thumb.webp");
  }
} finally {
  await browser.close();
}
