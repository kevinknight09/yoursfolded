import { cards, cover, type Note } from "./cards";
import { inside, loadLettering } from "./paper";

// Card contents are in the hash. Never put them or tracking parameters in the public credit.
const site = new URL(location.pathname, location.origin);
export const publicSite =
  /^(localhost|127\.|\[::1\]|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(
    site.hostname,
  )
    ? ""
    : site.href;
const waitImage = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};
const canvas = (width: number, height: number) =>
  Object.assign(document.createElement("canvas"), { width, height });
const ease = (t: number) =>
  (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;

async function artwork(note: Note, photo: boolean) {
  const [front, stamp] = await Promise.all([
    waitImage(cover(note.id)),
    waitImage("./postmark.svg"),
    loadLettering(),
    document.fonts.load('600 48px "Playfair Display Variable"'),
    document.fonts.load('italic 500 48px "Playfair Display Variable"'),
    document.fonts.load('500 26px "DM Sans Variable"'),
  ]);
  const message = canvas(1200, 1500);
  inside(message, note);
  const back = canvas(600, 750),
    b = back.getContext("2d")!;
  b.fillStyle = "#fffaf0";
  b.fillRect(0, 0, 600, 750);
  b.drawImage(stamp, 156, 289, 288, 172);
  const scale = photo ? 1.5 : 1;
  const stage = canvas(720 * scale, 1280 * scale),
    c = stage.getContext("2d", { alpha: false })!;
  c.scale(scale, scale);
  c.textAlign = "center";
  c.imageSmoothingQuality = "high";
  function page(img: CanvasImageSource, x: number, y: number, w: number) {
    c.save();
    c.shadowColor = "#50261245";
    c.shadowBlur = 26 * scale;
    c.shadowOffsetY = 11 * scale;
    c.drawImage(img, x, y, w, w * 1.25);
    c.restore();
  }
  function star(x: number, y: number, r: number) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.moveTo(0, -r);
    for (let i = 0; i < 4; i++) {
      c.quadraticCurveTo(0, 0, r, 0);
      c.rotate(Math.PI / 2);
    }
    c.fill();
    c.restore();
  }
  function draw(time: number, duration: number) {
    const bg = c.createRadialGradient(360, 610, 180, 360, 610, 790);
    bg.addColorStop(0, "#fffcf4");
    bg.addColorStop(1, "#f0dfc8");
    c.fillStyle = bg;
    c.fillRect(0, 0, 720, 1280);
    c.fillStyle = "#b68846";
    for (let i = 1; i <= 38; i++) {
      const x = (i * 281) % 714,
        y = 110 + ((i * 809) % 1050);
      c.globalAlpha = 0.55 + 0.4 * Math.sin(time * 1.7 + i * 11);
      star(x, y, 3 + ((i * 19) % 9));
    }
    c.globalAlpha = 1;
    const top = photo ? 78 : 148;
    c.fillStyle = "#8d2938";
    c.textAlign = "right";
    c.font = '600 46px "Playfair Display Variable"';
    c.fillText("Yours,", 356, top);
    c.font = 'italic 500 46px "Playfair Display Variable"';
    c.textAlign = "left";
    c.fillText("Folded", 366, top);
    c.textAlign = "center";
    c.fillStyle = "#ad7938";
    if (!photo) {
      star(360, 199, 14);
      star(330, 199, 6);
      star(390, 199, 6);
    }
    if (publicSite) {
      c.fillStyle = "#734535";
      c.font = '500 26px "DM Sans Variable"';
      c.fillText(
        (site.host + site.pathname).replace(/\/$/, ""),
        360,
        photo ? 1233 : 1127,
        635,
      );
    }
    if (photo) {
      page(front, 148, 116, 424);
      page(message, 148, 664, 424);
      return;
    }
    // Perspective around the spine. Pull back briefly to show the entire spread.
    const t = Math.min(time, duration - time);
    const opening = ease((t - 1.35) / 1.45),
      zoom = ease((t - 2.95) / 0.95);
    const spread = ease((t - 1.05) / 1.6) - zoom;
    const w = 594 - 286 * spread,
      h = w * 1.25;
    const spine = 360 - w / 2 + spread * w * 0.5,
      y = 640 - h / 2;
    if (opening === 0) {
      page(front, spine, y, w);
      return;
    }
    page(message, spine, y, w);
    const angle = opening * Math.PI,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    const shade = c.createLinearGradient(spine, 0, spine + w * 0.27, 0);
    shade.addColorStop(0, "rgba(64,31,9," + (0.18 + 0.25 * sin) + ")");
    shade.addColorStop(1, "rgba(64,31,9,0)");
    c.fillStyle = shade;
    c.fillRect(spine, y, w, h);
    const leaf = cos > 0 ? front : back;
    const edge = (u: number) => spine + (w * u * cos) / (1 - u * sin * 0.24);
    if (opening === 1) {
      page(back, edge(1), y, spine - edge(1));
      return;
    }
    if (Math.abs(cos) < 0.003) return;
    const slices = 180;
    for (let i = 0; i < slices; i++) {
      const u = i / slices,
        v = (i + 1) / slices;
      const hh = h / (1 - (u + v) * sin * 0.12);
      const sx = cos > 0 ? u : 1 - v;
      const left = Math.min(edge(u), edge(v)),
        sw = Math.abs(edge(v) - edge(u)) + 0.65;
      c.drawImage(
        leaf,
        leaf.width * sx,
        0,
        leaf.width / slices,
        leaf.height,
        left,
        640 - hh / 2,
        sw,
        hh,
      );
    }
    c.fillStyle = "rgba(48,23,4," + sin * 0.25 + ")";
    c.beginPath();
    c.moveTo(spine, y);
    c.lineTo(edge(1), 640 - h / (2 - 0.48 * sin));
    c.lineTo(edge(1), 640 + h / (2 - 0.48 * sin));
    c.lineTo(spine, y + h);
    c.fill();
  }
  return { stage, draw };
}

export async function makeMedia(
  n: Note,
  kind: "video" | "photo",
  signal: AbortSignal,
  progress: (percent: number) => void,
) {
  // Unlock the recorder's audio path while the user's tap is still active.
  // The WebCodecs path uses the encoded soundtrack directly.
  const context =
    kind === "video" && typeof AudioContext !== "undefined"
      ? new AudioContext()
      : null;
  try {
    return await renderMedia(n, kind, signal, progress, context);
  } finally {
    await context?.close();
  }
}

async function renderMedia(
  n: Note,
  kind: "video" | "photo",
  signal: AbortSignal,
  progress: (percent: number) => void,
  context: AudioContext | null,
) {
  const { stage, draw } = await artwork(n, kind === "photo");
  const name = "Yours-Folded-" + cards[n.id].name.replaceAll(" ", "-");
  signal.throwIfAborted();
  if (kind === "photo") {
    draw(0, 0);
    const blob = await new Promise<Blob>((resolve, reject) =>
      stage.toBlob((b) => (b ? resolve(b) : reject()), "image/jpeg", 0.95),
    );
    return new File([blob], name + ".jpg", { type: "image/jpeg" });
  }
  // Each pre-encoded cut includes its own soft ending. No device AAC encoder is required.
  const readingTime = 8 + (n.to + n.body + n.from).length / 16;
  const duration =
    [16, 20, 24, 30].find((seconds) => seconds >= readingTime) ?? 30;
  const response = await fetch("./music/warmth-" + duration + ".m4a", {
    signal,
  });
  if (!response.ok) throw new Error("Music unavailable");
  const music = await response.arrayBuffer();
  const fps = 24;
  if (typeof VideoEncoder !== "undefined") {
    const {
      Output,
      BufferTarget,
      CanvasSource,
      Input,
      MP4,
      BufferSource,
      EncodedAudioPacketSource,
      EncodedPacketSink,
      Mp4OutputFormat,
      canEncodeVideo,
    } = await import("mediabunny");
    const bitrate = 4_000_000;
    if (await canEncodeVideo("avc", { width: 720, height: 1280, bitrate })) {
      const output = new Output({
        format: new Mp4OutputFormat({ fastStart: "in-memory" }),
        target: new BufferTarget(),
      });
      const source = new CanvasSource(stage, { codec: "avc", bitrate });
      output.addVideoTrack(source, { frameRate: fps });
      const input = new Input({
        formats: [MP4],
        source: new BufferSource(music),
      });
      const soundtrack = new EncodedAudioPacketSource("aac");
      output.addAudioTrack(soundtrack);
      try {
        const track = await input.getPrimaryAudioTrack();
        const decoderConfig = await track?.getDecoderConfig();
        if (!track || !decoderConfig) throw new Error("Missing soundtrack");
        const packets = new EncodedPacketSink(track).packets();
        let next = await packets.next();
        await output.start();
        for (let i = 0; i < duration * fps; i++) {
          signal.throwIfAborted();
          while (!next.done && next.value.timestamp < (i + 1) / fps) {
            // Skip AAC priming samples before the first visible frame.
            if (next.value.timestamp >= 0)
              await soundtrack.add(next.value, { decoderConfig });
            next = await packets.next();
          }
          draw(i / fps, duration);
          await source.add(i / fps, 1 / fps);
          if (i % 6 === 0) {
            progress(Math.floor((i * 100) / (duration * fps)));
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        await output.finalize();
        return new File([output.target.buffer!], name + ".mp4", {
          type: "video/mp4",
        });
      } catch {
        await output.cancel().catch(() => {});
        signal.throwIfAborted();
      } finally {
        input.dispose();
      }
    }
  }
  // Older phones may only offer a real-time recorder.
  signal.throwIfAborted();
  if (!context || !stage.captureStream || typeof MediaRecorder === "undefined")
    throw new Error("unsupported");
  const mimeType = [
    "video/mp4;codecs=avc1.42001f,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp8,opus",
  ].find((m) => MediaRecorder.isTypeSupported(m));
  if (!mimeType) throw new Error("unsupported");
  const stream = stage.captureStream(fps);
  try {
    const destination = context.createMediaStreamDestination();
    const song = context.createBufferSource();
    song.buffer = await context.decodeAudioData(music.slice(0));
    song.connect(destination);
    stream.addTrack(destination.stream.getAudioTracks()[0]);
    signal.throwIfAborted();
    if (context.state !== "running") throw new Error("Audio not active");
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 4000000,
    });
    const chunks: Blob[] = [];
    await new Promise<void>((resolve, reject) => {
      let frame = 0;
      const stop = () => {
        cancelAnimationFrame(frame);
        if (recorder.state !== "inactive") recorder.stop();
      };
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        stop();
        reject();
      };
      recorder.onstop = () => {
        signal.removeEventListener("abort", stop);
        resolve();
      };
      signal.addEventListener("abort", stop, { once: true });
      draw(0, duration);
      recorder.start();
      song.start();
      const start = performance.now();
      function tick() {
        const t = (performance.now() - start) / 1000;
        draw(t, duration);
        progress(Math.min(100, Math.floor((100 * t) / duration)));
        if (t >= duration) stop();
        else frame = requestAnimationFrame(tick);
      }
      tick();
    });
    signal.throwIfAborted();
    if (!chunks.length) throw new Error("empty video");
    const type = mimeType.split(";")[0];
    return new File(chunks, name + "." + type.split("/")[1], { type });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}
