import React, { useEffect, useState } from "react";

export default function Preview({
  nav,
  options,
  photos = [],
  setPhotos,
  collage,
  setCollage,
}) {
  const [baseStrip, setBaseStrip] = useState(collage || null);
  const [displayStrip, setDisplayStrip] = useState(collage || null);
  const [brightness, setBrightness] = useState(1);
  const [filter, setFilter] = useState("none"); // none | warm | cool | punch
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // ---------- helpers ----------
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      if (!src) {
        reject(new Error("Empty image src"));
        return;
      }
      const img = new Image();
      try {
        img.crossOrigin = "anonymous";
      } catch (_) {}
      img.onload = () => resolve(img);
      img.onerror = (err) =>
        reject(new Error("Failed to load image: " + String(err)));
      img.src = src;
    });
  }

  async function buildStripFromPhotos() {
    const frames = photos.filter(Boolean);
    if (!frames.length) {
      throw new Error("No photos to build strip.");
    }

    const imgs = [];
    for (const src of frames) {
      try {
        const img = await loadImage(src);
        imgs.push(img);
      } catch (e) {
        console.warn("Skip broken image:", e);
      }
    }
    if (!imgs.length) {
      throw new Error("No valid images to build strip.");
    }

    // 600 x 1800 vertical strip (3 slots)
    const stripW = 600;
    const stripH = 1800;
    const slotH = stripH / 3;

    const canvas = document.createElement("canvas");
    canvas.width = stripW;
    canvas.height = stripH;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, stripW, stripH);

    for (let i = 0; i < 3; i++) {
      const img = imgs[Math.min(i, imgs.length - 1)];
      const x = 0;
      const y = i * slotH;
      const w = stripW;
      const h = slotH;

      const scale = Math.max(w / img.width, h / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = x + (w - drawW) / 2;
      const dy = y + (h - drawH) / 2;

      if (options && options.mode === "bw") {
        ctx.filter = "grayscale(100%)";
      } else {
        ctx.filter = "none";
      }

      ctx.drawImage(img, 0, 0, img.width, img.height, dx, dy, drawW, drawH);
      ctx.filter = "none";
    }

    return canvas.toDataURL("image/png");
  }

  function clampChannel(v) {
    if (v < 0) return 0;
    if (v > 255) return 255;
    return v;
  }

  async function applyAdjustments(srcDataUrl, brightnessFactor, filterName) {
    if (!srcDataUrl) return null;
    const img = await loadImage(srcDataUrl);

    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext("2d");

    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    const bf = brightnessFactor <= 0 ? 0.01 : brightnessFactor;
    let contrast = 1;
    let warmShift = 0;
    let coolShift = 0;

    if (filterName === "warm") {
      warmShift = 10; // push reds a bit
    } else if (filterName === "cool") {
      coolShift = 10; // push blues a bit
    } else if (filterName === "punch") {
      contrast = 1.15;
    }

    const cFactor = contrast;
    const cOffset = 128 * (1 - cFactor);

    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      // brightness first
      r = r * bf;
      g = g * bf;
      b = b * bf;

      // contrast (punch)
      if (filterName === "punch") {
        r = r * cFactor + cOffset;
        g = g * cFactor + cOffset;
        b = b * cFactor + cOffset;
      }

      // warm / cool tint
      if (filterName === "warm") {
        r = r + warmShift;
        g = g + warmShift * 0.3;
      } else if (filterName === "cool") {
        b = b + coolShift;
        g = g + coolShift * 0.2;
      }

      data[i] = clampChannel(r);
      data[i + 1] = clampChannel(g);
      data[i + 2] = clampChannel(b);
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL("image/png");
  }

  // ---------- build base strip when arriving here ----------
  useEffect(() => {
    let cancelled = false;

    async function run() {
      setError(null);
      setBusy(true);
      try {
        const strip = await buildStripFromPhotos();
        if (cancelled) return;

        setBaseStrip(strip);
        setDisplayStrip(strip);
        if (setCollage) {
          setCollage(strip);
        }
      } catch (e) {
        console.error("Preview build error:", e);
        if (!cancelled) {
          setError(
            "Could not build strip from photos. Try recapturing your photos."
          );
        }
      } finally {
        if (!cancelled) {
          setBusy(false);
        }
      }
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [photos, options, setCollage]);

  // ---------- re-apply brightness + filter when sliders change ----------
  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (!baseStrip) return;
      try {
        const adjusted = await applyAdjustments(baseStrip, brightness, filter);
        if (!cancelled) {
          setDisplayStrip(adjusted);
        }
      } catch (e) {
        console.warn("Adjustment error (non-fatal):", e);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [baseStrip, brightness, filter]);

  // ---------- handlers ----------
  function handleBack() {
    if (nav && typeof nav.go === "function") {
      nav.go("capture");
    }
  }

  function handleSaveAndPrint() {
    if (!displayStrip && !baseStrip) {
      alert("No strip ready yet.");
      return;
    }
    if (setCollage) {
      setCollage(displayStrip || baseStrip);
    }
    if (nav && typeof nav.go === "function") {
      nav.go("export");
    }
  }

  function handleResetBrightness() {
    setBrightness(1);
  }

  const filledCount = (photos || []).filter(Boolean).length;

  function filterButtonStyle(name) {
    const active = filter === name;
    return {
      padding: "8px 12px",
      borderRadius: 999,
      border: active ? "1px solid #1d4ed8" : "1px solid #e5e7eb",
      background: active ? "rgba(37,99,235,0.08)" : "#ffffff",
      color: active ? "#1d4ed8" : "#4b5563",
      fontSize: 12,
      cursor: "pointer",
      minWidth: 70,
      textAlign: "center",
      whiteSpace: "nowrap",
    };
  }

  // ---------- UI ----------
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f5f5f7",
        display: "flex",
        justifyContent: "center",
        padding: "32px 20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 1100,
          background: "#ffffff",
          borderRadius: 28,
          boxShadow: "0 24px 80px rgba(15,23,42,0.18)",
          padding: 24,
          display: "grid",
          gridTemplateColumns: "minmax(0, 2.5fr) minmax(0, 2fr)",
          gap: 24,
        }}
      >
        {/* LEFT: strip preview */}
        <div
          style={{
            borderRadius: 24,
            border: "1px solid #e5e7eb",
            background: "#f9fafb",
            padding: 20,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 220,
              borderRadius: 28,
              background: "#ffffff",
              boxShadow: "0 16px 50px rgba(15,23,42,0.2)",
              padding: 12,
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: "#9ca3af",
                textAlign: "center",
                marginBottom: 6,
              }}
            >
              mac photobooth · preview
            </div>
            <div
              style={{
                width: "100%",
                aspectRatio: "1 / 3",
                borderRadius: 18,
                overflow: "hidden",
                background: "#e5e7eb",
              }}
            >
              {displayStrip ? (
                <img
                  src={displayStrip}
                  alt="Preview strip"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              ) : (
                <div
                  style={{
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    color: "#9ca3af",
                  }}
                >
                  {busy ? "Building strip…" : "No strip yet"}
                </div>
              )}
            </div>
            <div
              style={{
                fontSize: 11,
                color: "#9ca3af",
                textAlign: "center",
                marginTop: 6,
              }}
            >
              2×6&quot; print layout
            </div>
          </div>
        </div>

        {/* RIGHT: controls + thumbnails */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                color: "#6b7280",
                textTransform: "uppercase",
                letterSpacing: 1,
                marginBottom: 4,
              }}
            >
              Step 4 · Edit &amp; preview
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: 26,
                color: "#0f172a",
              }}
            >
              Fine-tune your strip
            </h2>
            <p
              style={{
                marginTop: 6,
                fontSize: 13,
                color: "#6b7280",
              }}
            >
              Adjust brightness, apply a filter, and confirm your 3 photos
              before sending to print. You captured <strong>{filledCount}</strong>{" "}
              photo{filledCount === 1 ? "" : "s"}.
            </p>
          </div>

          {error && (
            <div
              style={{
                padding: 10,
                borderRadius: 14,
                background: "#fee2e2",
                color: "#991b1b",
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}

          {/* Brightness control */}
          <div
            style={{
              padding: 14,
              borderRadius: 18,
              background: "#f9fafb",
              border: "1px solid #e5e7eb",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 6,
                fontSize: 13,
              }}
            >
              <span style={{ color: "#4b5563" }}>Brightness</span>
              <span style={{ color: "#6b7280" }}>
                {brightness.toFixed(2)}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
              }}
            >
              <input
                type="range"
                min="0.6"
                max="1.4"
                step="0.02"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                style={{ flex: 1 }}
              />
              <button
                onClick={handleResetBrightness}
                style={{
                  padding: "8px 12px",
                  borderRadius: 999,
                  border: "1px solid #e5e7eb",
                  background: "#ffffff",
                  fontSize: 12,
                  color: "#6b7280",
                  cursor: "pointer",
                }}
              >
                Reset
              </button>
            </div>
          </div>

          {/* Filter buttons */}
          <div
            style={{
              padding: 14,
              borderRadius: 18,
              background: "#f9fafb",
              border: "1px solid #e5e7eb",
            }}
          >
            <div
              style={{
                fontSize: 13,
                color: "#4b5563",
                marginBottom: 8,
              }}
            >
              Filters
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <button
                style={filterButtonStyle("none")}
                onClick={() => setFilter("none")}
              >
                Original
              </button>
              <button
                style={filterButtonStyle("warm")}
                onClick={() => setFilter("warm")}
              >
                Warm
              </button>
              <button
                style={filterButtonStyle("cool")}
                onClick={() => setFilter("cool")}
              >
                Cool
              </button>
              <button
                style={filterButtonStyle("punch")}
                onClick={() => setFilter("punch")}
              >
                Punchy
              </button>
            </div>
          </div>

          {/* Thumbnails row */}
          <div
            style={{
              padding: 14,
              borderRadius: 18,
              background: "#f9fafb",
              border: "1px solid #e5e7eb",
            }}
          >
            <div
              style={{
                fontSize: 13,
                color: "#4b5563",
                marginBottom: 8,
              }}
            >
              Captured photos
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
              }}
            >
              {[0, 1, 2].map((idx) => {
                const src = photos[idx];
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      aspectRatio: "3/4",
                      borderRadius: 14,
                      overflow: "hidden",
                      background: "#e5e7eb",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={"thumb-" + (idx + 1)}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <span
                        style={{
                          fontSize: 11,
                          color: "#9ca3af",
                        }}
                      >
                        Empty
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <div
              style={{
                marginTop: 6,
                fontSize: 11,
                color: "#9ca3af",
              }}
            >
              Want to change a photo? Go back to capture and retake.
            </div>
          </div>

          {/* navigation buttons */}
          <div
            style={{
              marginTop: "auto",
              display: "flex",
              gap: 10,
            }}
          >
            <button
              onClick={handleBack}
              style={{
                flex: 1,
                padding: "14px 16px",
                borderRadius: 999,
                border: "1px solid #e5e7eb",
                background: "#ffffff",
                color: "#4b5563",
                fontSize: 15,
                cursor: "pointer",
              }}
            >
              ← Back to capture
            </button>
            <button
              onClick={handleSaveAndPrint}
              disabled={busy || !displayStrip}
              style={{
                flex: 1.3,
                padding: "14px 18px",
                borderRadius: 999,
                border: "none",
                fontSize: 15,
                fontWeight: 600,
                cursor:
                  busy || !displayStrip ? "default" : "pointer",
                background:
                  busy || !displayStrip
                    ? "#e5e7eb"
                    : "linear-gradient(135deg,#111827,#1d4ed8,#38bdf8)",
                color:
                  busy || !displayStrip ? "#9ca3af" : "#f9fafb",
                boxShadow:
                  busy || !displayStrip
                    ? "none"
                    : "0 14px 40px rgba(37,99,235,0.35)",
              }}
            >
              {busy ? "Preparing…" : "Apply & go to print"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
