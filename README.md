# Yours, Folded

A static New Year’s card studio for 2027. All illustrations, fonts and scripts are included. No account, server code, API keys or database are needed.

Choose **Bengali** for Kolkata Calling, Alpana and River at Dawn. All covers and suggested greetings are in English. Selecting a different cover preserves a wish you have picked or written yourself.

## Hosting

Import the GitHub repository into Netlify. The included `netlify.toml` builds the site with Node 24 and publishes `dist` on each production branch update.

Extract `yoursfolded-hosting.zip` and publish its contents as a static website. Keep `index.html`, `assets/`, `art/`, the SVG files and the notices together. Alternatively use the source with `npm ci`, build command `npm run build`, and publish directory `dist`.

Use HTTPS for clipboard and device sharing. The site can live at the domain root or in a subfolder with a trailing slash. Open it at the public address before making cards for other people. Links made on localhost point back to localhost. Try a link from your live site in a private browser window before announcing it.

## How cards work

The link contains a compressed copy of the design number, lettering, recipient, message and signature after `#card=`. A visitor can open it in a browser even if they have never used Yours, Folded. Anyone with a copy can read the card. The link is not encrypted and there is no revocation service. Share the whole link including the fragment. Keep the original site URL, design numbers and fonts available so earlier links still work.

Saved hearts are stored in that browser only. An unfinished note stays available while browsing different covers in the same page. Refreshing clears it. The browser creates the PDF locally. Text uses the recipient device’s fallback fonts for characters outside the supplied fonts.

## Sharing on phones

Choose **Preview & share** and then **Send as video** or **Send as photo**. The browser prepares a portrait animation with an original instrumental generated with Sound, or a portrait JPEG with the front and inside. The four cuts under `public/music/` match the video lengths and fade out at the end. Press play to hear the preview. MP4 is preferred, with WebM available on some devices. Leave the tab visible during export. If device sharing is unavailable, download the file and attach it in the destination app.

The website address comes from the current deployment without the query or card fragment. It appears in the file and follows the sender’s name in the share caption. Leave From blank for “You’ve received a card”. Some apps discard captions, so there is also a copy button. Local exports leave the address blank. The Instagram follow link appears only on the gallery. Names and messages are processed on the device. Avoid private or confidential information in cards and captions.

## Visitor counts

After deployment, open **Analytics & metrics → Analytics** in the Netlify project. Enable Analytics if needed and check your plan before confirming. The Unique visitors chart counts distinct IP addresses per day by default. These are estimates, and the same person can appear on different days. See [Netlify Web Analytics](https://docs.netlify.com/manage/monitoring/web-analytics/overview/). The site embeds no tracking scripts or Instagram widgets.

## Paper

Choose A4 or US Letter, then print the one-page PDF in portrait at actual size, single-sided. Place the printed side face up with the cover at bottom right. The note and postmark will look upside down.

1. Fold the top half away from you, behind the bottom half.
2. Fold the left half behind the right half. The illustrated front faces you.
3. Open the front from the right edge. The note is on the right.

The small marks at the edges show the fold centers. No cutting or duplex printing is needed.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. For a production check run `npm run build`, then `npm test` with Chrome installed. Set `TEST_BROWSER=msedge` to use Edge. The smoke test starts its own preview server, checks the gallery and link round trip, and writes screenshots and two sample PDFs under `qa/`. Run `npm run preview` to inspect the build yourself.

The gallery and presets are in `src/cards.ts`, the interaction code in `src/main.ts`, and print layout in `src/paper.ts`. See `ARTWORK.md` for the prompts used to create the images in `public/art/`.

## A short reel idea

Open with a close-up of the folded card and the line “Remember getting a real New Year’s card?” Cut to the gallery on a phone, choose Winter Haven, sign it, and tap Preview & share. Match the digital opening to your hand opening the paper card. End with the live address.
