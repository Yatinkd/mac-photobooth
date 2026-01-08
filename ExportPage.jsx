import React, { useEffect, useState } from "react";

// If you add public/overlay.png (600x1800, with transparent windows),
// it will be drawn on top 1:1.
const TEMPLATE_URL = "/overlay.png";

export default function ExportPage({
  photos = [],
  collage = null,
  layout = "strip3",
  colorMode = "color",
  onDone = () => {},
}) {
  const [finalUrl, setFinalUrl] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function build() {
      setError(null);
      setBusy(true);
      try {
        if (!photos || photos.length === 0) {
          setFinalUrl(null);
          setBusy(false);
          return;
        }
        const url = await buildStripFromPhotos(photos, colorMode);
        if (!cancelled) setFinalUrl(url);
      } catch (e) {
        console.error("Export build failed:", e);
        if (!cancelled) {
          setError(
            "Failed to build strip. " +
              (e && e.message ? e.message : String(e))
          );
          setFinalUrl(null);
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    }

    build();
    return () => {
      cancelled = true;
    };
  }, [photos, colorMode]);

  function download() {
    if (!finalUrl) return alert("No image available");
    const a = document.createElement("a");
    a.href = finalUrl;
    a.download = "photobooth_strip.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  // Print as 2x6 inch (5x15 cm) strip
  function printImage() {
    if (!finalUrl) return alert("No image available");

    const w = window.open("", "_blank");

    const html =
      '<html>' +
        '<head>' +
          '<title>Print strip</title>' +
          '<style>' +
            '@page { size: 2in 6in; margin: 0; }' +
            'html,body { margin:0; padding:0; width:2in; height:6in;' +
            'display:flex; align-items:center; justify-content:center; background:#ffffff; }' +
            'img { width:100%; height:100%; object-fit:contain; }' +
          '</style>' +
        '</head>' +
        '<body>' +
          '<img src="' + finalUrl + '" />' +
        '</body>' +
      '</html>';

    w.document.write(html);
    w.document.close();

    const timer = setInterval(() => {
      try {
        if (w.document.readyState === "complete") {
          clearInterval(timer);
          w.focus();
          w.print();
        }
      } catch {
        clearInterval(timer);
      }
    }, 200);
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: 20,
        background: "#020617",
        color: "#e5e7eb",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: 900 }}>
        <h2>Export / Print</h2>

        {error && (
          <div style={{ color: "salmon", marginBottom: 10 }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {busy && <div style={{ marginBottom: 10 }}>Building strip…</div>}

        {/* Preview area – shows the full 600x1800 strip, scaled to fit width */}
        <div
          style={{
            marginTop: 12,
            background: "#0b1120",
            borderRadius: 16,
            padding: 16,
            display: "flex",
            justifyContent: "center",
          }}
        >
          {finalUrl ? (
            <div
              style={{
                width: "260px",      // visual width on screen
                overflowY: "visible" // no cropping; just scale down
              }}
            >
              <img
                src={finalUrl}
                alt="strip"
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  borderRadius: 18,
                  boxShadow: "0 25px 70px rgba(0,0,0,0.8)",
                }}
              />
            </div>
          ) : (
            <div
              style={{
                height: 320,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: 0.7,
                fontSize: 13,
              }}
            >
              No strip yet — capture photos first.
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button
            onClick={onDone}
            style={{
              padding: "10px 12px",
              borderRadius: 999,
              border: "1px solid rgba(148,163,184,0.7)",
              background: "transparent",
              color: "#e5e7eb",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            Done / New session
          </button>
          <button
            onClick={download}
            disabled={!finalUrl}
            style={{
              padding: "10px 12px",
              borderRadius: 999,
              border: "none",
              background: finalUrl
                ? "linear-gradient(90deg,#7c3aed,#06b6d4)"
                : "rgba(148,163,184,0.5)",
              color: "#020617",
              fontWeight: 600,
              cursor: finalUrl ? "pointer" : "default",
            }}
          >
            Download
          </button>
          <button
            onClick={printImage}
            disabled={!finalUrl}
            style={{
              padding: "10px 12px",
              borderRadius: 999,
              border: "none",
              background: finalUrl
                ? "linear-gradient(90deg,#22c55e,#4ade80)"
                : "rgba(148,163,184,0.5)",
              color: "#022c22",
              fontWeight: 600,
              cursor: finalUrl ? "pointer" : "default",
            }}
          >
            Print
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------- Strip builder + overlay ------- */

async function buildStripFromPhotos(photos, colorMode) {
  const maxSlots = 3;
  const used = photos.slice(0, maxSlots);

  const images = await Promise.all(used.map(loadImage));

  // 🔹 EXACT strip size
  const STRIP_W = 600;
  const STRIP_H = 1800;

  const canvas = document.createElement("canvas");
  canvas.width = STRIP_W;
  canvas.height = STRIP_H;
  const ctx = canvas.getContext("2d");

  // white background strip
  ctx.fillStyle = "#f9fafb";
  ctx.fillRect(0, 0, STRIP_W, STRIP_H);

  // layout math
  const PAD_X = 40;      // left/right padding
  const PAD_TOP = 40;    // top padding
  const PAD_BOTTOM = 200; // bottom padding (for logo / text area)
  const GAP = 60;        // gap between photos

  const innerW = STRIP_W - PAD_X * 2;
  const photoAreaHeight = STRIP_H - PAD_TOP - PAD_BOTTOM - GAP * 2;
  const SLOT_H = photoAreaHeight / 3; // each photo slot height

  const frameMargin = 16; // white border inside each slot

  for (let i = 0; i < maxSlots; i++) {
    const slotY = PAD_TOP + i * (SLOT_H + GAP);

    const fx = PAD_X;
    const fy = slotY;
    const fw = innerW;
    const fh = SLOT_H;

    // outer white slot
    ctx.fillStyle = "#f9fafb";
    ctx.fillRect(fx, fy, fw, fh);

    // inner black frame where photo goes
    const ix = fx + frameMargin;
    const iy = fy + frameMargin;
    const iw = fw - frameMargin * 2;
    const ih = fh - frameMargin * 2;

    ctx.fillStyle = "#000000";
    ctx.fillRect(ix, iy, iw, ih);

    const img = images[i] || images[images.length - 1];
    if (!img) continue;

    const scale = Math.max(iw / img.width, ih / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = ix + (iw - drawW) / 2;
    const dy = iy + (ih - drawH) / 2;

    const filters = [];
    if (colorMode === "bw") filters.push("grayscale(100%)");
    filters.push("brightness(1.25)");
    ctx.filter = filters.join(" ");

    ctx.drawImage(img, 0, 0, img.width, img.height, dx, dy, drawW, drawH);
    ctx.filter = "none";
  }

  // 🔹 Optional overlay PNG, must also be 600x1800
  if (TEMPLATE_URL) {
    try {
      const overlay = await loadImage(TEMPLATE_URL);
      ctx.globalAlpha = 1.0; // use transparency from PNG itself
      ctx.drawImage(overlay, 0, 0, STRIP_W, STRIP_H);
      ctx.globalAlpha = 1;
    } catch (e) {
      console.warn("Overlay failed, using plain strip only:", e);
    }
  }

  return canvas.toDataURL("image/png");
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    try {
      img.crossOrigin = "anonymous";
    } catch (e) {}
    img.onload = () => resolve(img);
    img.onerror = (err) =>
      reject(new Error("Failed to load image: " + String(err)));
    img.src = src;
  });
}

