import React, { useEffect, useState } from "react";

/*
  Collage page:
  - receives `photos` (array of dataURLs) and `options.layout`
  - creates a combined dataURL and calls setCollage(result)
  - displays the result and offers actions
*/

// local sample template/watermark (uploaded file available in the environment)
const WATERMARK = "/mnt/data/Screenshot 2025-11-19 at 12.04.17 PM.png";

export default function Collage({ nav, options, photos = [], collage, setCollage }) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function make() {
      setBusy(true);
      try {
        const result = await combinePhotos(photos, options.layout);
        if (!cancelled) setCollage(result);
      } catch (e) {
        console.error("collage error", e);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }
    make();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photos, options?.layout]);

  // combine helper
  async function combinePhotos(frames, layout) {
    // ensure we have at least one image
    if (!frames || !frames.length) return null;

    // load images
    const imgs = await Promise.all(frames.map(src => new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = src;
    })));

    // sizes: normalize to first image width/height
    const w = imgs[0].width;
    const h = imgs[0].height;

    if (layout === "single") {
      // single: keep original size (or scale down)
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0,0,c.width,c.height);
      ctx.drawImage(imgs[0], 0, 0, c.width, c.height);
      // watermark
      await drawWatermark(ctx, c.width, c.height);
      return c.toDataURL("image/png");
    }

    if (layout === "grid2x2") {
      const cols = 2, rows = 2;
      const c = document.createElement("canvas");
      c.width = w * cols;
      c.height = h * rows;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0,0,c.width,c.height);
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const img = imgs[idx] || imgs[imgs.length - 1];
          ctx.drawImage(img, col * w, r * h, w, h);
          idx++;
        }
      }
      // watermark
      await drawWatermark(ctx, c.width, c.height);
      return c.toDataURL("image/png");
    }

    
    // default: strip3 (vertical) - REPLACED: fixed small 600x1800 photo strip
    {
      // FIXED SMALL PHOTO STRIP SIZE
      const STRIP_W = 600;
      const STRIP_H = 1800; // 3 photos stacked
      const SLOT_H = Math.floor(STRIP_H / 3);

      const c = document.createElement("canvas");
      c.width = STRIP_W;
      c.height = STRIP_H;
      const ctx = c.getContext("2d");

      // background fill
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, STRIP_W, STRIP_H);

      // layout for photos: simple margin + slot height
      const marginX = 16;
      const gapY = 10;
      const slotW = STRIP_W - marginX * 2;
      const slotH = SLOT_H - gapY;

      let y = Math.floor(gapY/2);

      imgs.forEach((img, idx) => {
        if (!img) return;
        // cover-like scaling so image fills the slot
        const scale = Math.max(slotW / img.width, slotH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const dx = marginX + (slotW - drawW) / 2;
        const dy = y + (slotH - drawH) / 2;

        // subtle frame behind each photo
        ctx.fillStyle = "#ffffff";
        const framePad = 6;
        const fx = marginX - framePad;
        const fy = y - framePad;
        const fw = slotW + framePad * 2;
        const fh = slotH + framePad * 2;
        const r = 12;
        ctx.beginPath();
        ctx.moveTo(fx + r, fy);
        ctx.lineTo(fx + fw - r, fy);
        ctx.quadraticCurveTo(fx + fw, fy, fx + fw, fy + r);
        ctx.lineTo(fx + fw, fy + fh - r);
        ctx.quadraticCurveTo(fx + fw, fy + fh, fx + fw - r, fy + fh);
        ctx.lineTo(fx + r, fy + fh);
        ctx.quadraticCurveTo(fx, fy + fh, fx, fy + fh - r);
        ctx.lineTo(fx, fy + r);
        ctx.quadraticCurveTo(fx, fy, fx + r, fy);
        ctx.closePath();
        ctx.fill();

        // draw the image
        ctx.drawImage(img, 0, 0, img.width, img.height, dx, dy, drawW, drawH);

        y += SLOT_H;
      });

      // keep existing watermark behavior if available (non-fatal)
      try { await drawWatermark(ctx, c.width, c.height); } catch (e) {}

      return c.toDataURL("image/png");
    }

  }

  // draws a small watermark/template into bottom-right corner
  function drawWatermark(ctx, fullW, fullH) {
    return new Promise((res) => {
      const i = new Image();
      i.onload = () => {
        try {
          const scale = Math.min(0.18, (fullW / i.width) * 0.18);
          const iw = Math.max(60, i.width * scale);
          const ih = Math.max(60, i.height * scale);
          const padding = 14;
          ctx.globalAlpha = 0.92;
          ctx.drawImage(i, fullW - iw - padding, fullH - ih - padding, iw, ih);
          ctx.globalAlpha = 1;
        } catch (e) {
          console.warn("watermark draw failed", e);
        }
        res();
      };
      i.onerror = () => res(); // ignore watermark errors
      i.src = WATERMARK;
    });
  }

  function download() {
    if (!collage) return;
    const a = document.createElement("a");
    a.href = collage;
    a.download = "photobooth_collage.png";
    a.click();
  }

  return (
    <div style={{ width: "100%", maxWidth: 900, padding: 18 }}>
      <h3 style={{ marginTop: 0 }}>Auto-Collage</h3>

      {busy && <div style={{ opacity: 0.85 }}>Generating collage…</div>}

      <div style={{ marginTop: 12, minHeight: 260, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.02)", borderRadius: 10, padding: 10 }}>
        {collage ? (
          <img src={collage} alt="collage" style={{ maxWidth: "100%", borderRadius: 8 }} />
        ) : (
          <div style={{ opacity: 0.6 }}>No collage yet</div>
        )}
      </div>

      <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
        <button onClick={() => nav.go("capture")} style={{ padding: "10px 12px", borderRadius: 8 }}>Retake Photos</button>
        <button onClick={() => nav.go("preview")} style={{ padding: "10px 12px", borderRadius: 8, background: "linear-gradient(90deg,#7c3aed,#06b6d4)", color: "#001219", border: "none" }}>Edit & Preview →</button>
        <button onClick={download} style={{ padding: "10px 12px", borderRadius: 8 }}>Download</button>
        <button onClick={() => { window.open(collage, "_blank"); }} style={{ padding: "10px 12px", borderRadius: 8 }}>Open</button>
      </div>
    </div>
  );
}
