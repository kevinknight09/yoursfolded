import { chromium } from "playwright-core";
import { preview } from "vite";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { PDFDocument, PageSizes } from "pdf-lib";
await fs.mkdir("qa", { recursive: true });
const server = await preview({ preview: { host: "127.0.0.1", port: 4190 } });
const url = server.resolvedUrls.local[0];
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.TEST_BROWSER || "chrome",
    headless: true,
  });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (err) => {
    console.log(err);
    errors.push(err.message);
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const click = (act, i = "") =>
    page
      .locator(
        '[data-act="' + act + '"]' + (i !== "" ? '[data-i="' + i + '"]' : ""),
      )
      .first()
      .click();
  async function shot(name) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    await page.screenshot({ path: "qa/" + name + ".png" });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
      name,
    );
  }
  await page.goto(url);
  await shot("home");
  assert.equal(await page.innerText(".brand"), "Yours, Folded");
  const credit = "Designed and developed by Rounak Saha";
  assert.equal(await page.innerText("footer .credit"), credit);
  await click("guide");
  await click("close");
  for (let i = 1; i < 6; i++) {
    await click("filter", i);
    assert.equal(await page.locator("article").count(), i === 1 ? 3 : 2);
  }
  await click("filter", 0);
  await click("heart", 2);
  await page.reload();
  await click("saved");
  assert.equal(await page.locator("article").count(), 1);
  await click("heart", 2);
  await click("saved");
  assert.equal(await page.locator("article").count(), 11);
  await click("pick", 2);
  await shot("editor");
  await page.locator("#preset").selectOption("1");
  await page.fill("#to", "Dear Mira,");
  await page.fill("#from", "With love, Sam");
  await click("font", 1);
  await page.waitForTimeout(850);
  await shot("inside");
  await click("finish");
  await shot("share");
  assert.equal(
    await page.locator(".follow").getAttribute("href"),
    "https://www.instagram.com/catch_my_code/",
  );
  for (const kind of ["photo", "video"]) {
    await click(kind);
    const save = page.locator("[data-save-file]");
    await save.waitFor({ timeout: 60000 });
    await shot("export-" + kind);
    const download = page.waitForEvent("download");
    await save.click();
    const file = await download;
    const ext = kind === "photo" ? "jpg" : "mp4";
    assert.ok(file.suggestedFilename().endsWith("." + ext));
    await file.saveAs("qa/card." + ext);
    if (kind === "video") {
      const { Input, BufferSource, MP4 } = await import("mediabunny");
      const input = new Input({
        formats: [MP4],
        source: new BufferSource(await fs.readFile("qa/card.mp4")),
      });
      assert.ok(await input.getPrimaryAudioTrack(), "Export includes music");
      input.dispose();
    }
    await click("finish");
  }
  await click("copy");
  const link = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(link.startsWith(url + "#card="));
  for (const p of ["A4", "Letter"]) {
    await page.selectOption("#paper", p);
    const download = page.waitForEvent("download");
    await click("pdf");
    const file = "qa/" + p + ".pdf";
    const downloaded = await download;
    assert.ok(downloaded.suggestedFilename().startsWith("Yours-Folded-"));
    await downloaded.saveAs(file);
    const pdf = await PDFDocument.load(await fs.readFile(file));
    assert.equal(pdf.getPageCount(), 1);
    assert.ok(pdf.getTitle().startsWith("Yours, Folded"));
    assert.equal(pdf.getPage(0).getWidth(), PageSizes[p][0]);
  }
  await page.goto(link);
  await shot("delivery");
  assert.equal(await page.locator(".follow").count(), 0);
  assert.equal(await page.innerText(".brand"), "Yours, Folded");
  await click("flip");
  await page.waitForTimeout(1000);
  await shot("read");
  assert.equal(await page.innerText("footer .credit"), credit);
  assert.ok((await page.textContent(".transcript")).includes("Dear Mira,"));
  await page.goto(url + "#card=broken");
  await page.waitForSelector(".empty");
  await page.goto(url);
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await shot("home" + width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await click("pick", 0);
  await shot("mobile-edit");
  await click("clear");
  assert.ok(await page.isDisabled('[data-act="finish"]'));
  const custom = "Hello 你好 ✨ café 💌 <hello>";
  await page.fill("#body", custom);
  await click("finish");
  await shot("mobile-share");
  await click("photo");
  await page.locator("[data-save-file]").waitFor();
  await shot("mobile-export");
  await click("finish");
  await click("copy");
  await page.goto(await page.evaluate(() => navigator.clipboard.readText()));
  await click("flip");
  await page.waitForTimeout(1000);
  assert.ok((await page.textContent(".transcript")).includes(custom));
  await shot("mobile-read");
  await page.goto(url);
  await page.reload();
  await click("filter", 1);
  await shot("bengali-mobile");
  await page.locator("footer").screenshot({ path: "qa/footer.png" });
  await page.setViewportSize({ width: 1320, height: 900 });
  await shot("bengali");
  const wishes = new Set();
  for (const id of [8, 9, 10]) {
    await click("pick", id);
    const wish = await page.inputValue("#body");
    assert.doesNotMatch(wish, /[\u0980-\u09ff]/);
    wishes.add(wish);
    await click("font", id - 8);
    await click("inside");
    await page.waitForTimeout(900);
    await shot("inside-" + id);
    await click("close");
  }
  assert.equal(wishes.size, 3);
  await page.setViewportSize({ width: 390, height: 844 });
  await click("pick", 8);
  await page.fill("#to", "Dear Riya,");
  await page.fill("#from", "With love, Sam");
  await click("font", 0);
  await page.waitForTimeout(900);
  await shot("bengali-edit");
  await click("finish");
  const pdfDownload = page.waitForEvent("download");
  await click("pdf");
  await (await pdfDownload).saveAs("qa/bengali.pdf");
  await click("copy");
  await page.goto(await page.evaluate(() => navigator.clipboard.readText()));
  await page.reload();
  await click("flip");
  await page.waitForTimeout(1000);
  await shot("bengali-read");
  assert.match(
    await page.textContent(".transcript"),
    /Dear Riya, .*With love, Sam/,
  );
  await page.goto(url);
  await click("pick", 8);
  await page.fill("#body", "Cheers to 2027!");
  await click("close");
  await click("pick", 1);
  assert.equal(await page.inputValue("#body"), "Cheers to 2027!");
  // Simulate an HTTPS deployment without sharing files or contacting an external host.
  const deployed = "https://cards.example/";
  await page.route(deployed + "**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const response = await page.request.get(url + path.slice(1));
    await route.fulfill({ response });
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true });
    Object.defineProperty(navigator, "share", {
      value: async ({ text, files }) => {
        window.outgoing = [text, files[0].type];
      },
    });
  });
  await page.goto(deployed + "?from=test");
  await click("pick", 8);
  assert.match(await page.innerText(".privacy"), /confidential/);
  await page.fill("#from", "Rounak");
  await click("finish");
  await click("photo");
  await page.locator("[data-share-file]").click();
  assert.deepEqual(await page.evaluate(() => window.outgoing), [
    "Rounak sent you a card\n" + deployed,
    "image/jpeg",
  ]);
  await shot("public-share");
  await click("finish");
  await click("edit");
  await page.fill("#from", "   ");
  await click("finish");
  await click("video");
  await page.locator("[data-share-file]").click({ timeout: 60000 });
  assert.deepEqual(await page.evaluate(() => window.outgoing), [
    "You’ve received a card\n" + deployed,
    "video/mp4",
  ]);
  assert.deepEqual(errors, []);
  console.log("All checks passed");
} finally {
  await browser?.close();
  await server.close();
}
