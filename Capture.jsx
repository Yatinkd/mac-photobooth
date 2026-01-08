// src/pages/Capture.jsx
import React, { useEffect, useRef, useState } from "react";

export default function Capture({ nav, options, photos, setPhotos }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [isReady, setIsReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [status, setStatus] = useState("Align yourself in the frame.");
  const [error, setError] = useState(null);
  const [countdown, setCountdown] = useState(null);

  // Start camera once on mount
  useEffect(() => {
    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 1280, height: 720 },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }

        setIsReady(true);
        setStatus("Ready. Tap Capture 3 Photos.");
      } catch (e) {
        console.error("Camera error:", e);
        setError("Camera access failed. Check permissions and reload the page.");
        setStatus("Camera unavailable.");
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  // capture a centered square from the live video (800x800)
  function captureSingleFrame() {
    const v = videoRef.current;
    if (!v) return null;

    // video intrinsic size
    const vw = v.videoWidth || 1280;
    const vh = v.videoHeight || 720;
    const size = Math.min(vw, vh); // square crop

    // output square
    const OUT = 800;
    const canvas = document.createElement("canvas");
    canvas.width = OUT;
    canvas.height = OUT;
    const ctx = canvas.getContext("2d");

    const sx = (vw - size) / 2;
    const sy = (vh - size) / 2;

    ctx.drawImage(v, sx, sy, size, size, 0, 0, OUT, OUT);

    // optional B&W
    if (options && options.mode === "bw") {
      try {
        const imgData = ctx.getImageData(0, 0, OUT, OUT);
        const data = imgData.data;
        for (let i = 0; i < data.length; i += 4) {
          const g = (data[i] + data[i + 1] + data[i + 2]) / 3;
          data[i] = g;
          data[i + 1] = g;
          data[i + 2] = g;
        }
        ctx.putImageData(imgData, 0, 0);
      } catch (e) {
        // some browsers can throw crossOrigin errors; ignore gracefully
        console.warn("B&W filter failed:", e);
      }
    }

    return canvas.toDataURL("image/png");
  }

  // Handle sequence capture: 3 photos with timer between each
  async function handleCaptureStrip() {
    if (!isReady) {
      setStatus("Camera not ready yet. Wait a second and try again.");
      return;
    }
    if (isCapturing) return;

    setIsCapturing(true);
    setError(null);

    const timerSeconds =
      options && typeof options.timer === "number" ? options.timer : 3;

    try {
      // ensure photos array has 3 slots available
      setPhotos((prev) => {
        const arr = prev ? prev.slice() : [];
        while (arr.length < 3) arr.push(null);
        return arr;
      });

      for (let i = 0; i < 3; i++) {
        // visible countdown if timer > 0
        if (timerSeconds > 0) {
          for (let t = timerSeconds; t > 0; t--) {
            setCountdown(t);
            setStatus(`Get ready — capturing in ${t}…`);
            // wait 1s
            await new Promise((r) => setTimeout(r, 1000));
          }
          setCountdown(null);
        }

        // small pause before actual capture so overlay settles
        await new Promise((r) => setTimeout(r, 120));

        const shot = captureSingleFrame();
        if (shot) {
          setPhotos((prev) => {
            const arr = prev ? prev.slice() : [];
            // ensure length
            while (arr.length < 3) arr.push(null);
            arr[i] = shot;
            return arr;
          });
          setStatus("Captured " + (i + 1) + " of 3");
        } else {
          setStatus("Could not capture frame.");
        }
      }

      setStatus("All 3 photos captured. You can retake or continue.");
    } catch (e) {
      console.error("Capture error:", e);
      setError("Capture failed. Please try again.");
      setStatus("Capture failed.");
    } finally {
      setIsCapturing(false);
      setCountdown(null);
    }
  }

  function handleRetake() {
    setPhotos([]);
    setStatus("Photos cleared. Tap Capture 3 Photos again.");
  }

  function handleBack() {
    if (nav && typeof nav.go === "function") {
      nav.go("payment");
    }
  }

  function handleNext() {
    if (!nav || typeof nav.go !== "function") return;
    const count = (photos || []).filter(Boolean).length;
    if (count < 3) {
      setStatus("Capture all 3 photos before continuing.");
      return;
    }
    nav.go("preview"); // edit/preview page
  }

  const slots = [0, 1, 2];
  const photosArray = photos || [];
  const filledCount = photosArray.filter(Boolean).length;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f1f5f9",
        padding: "32px 20px",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 1100,
          background: "#fafafa",
          borderRadius: 28,
          boxShadow: "0 24px 80px rgba(15,23,42,0.25)",
          padding: 24,
          display: "grid",
          gridTemplateColumns: "minmax(0, 3fr) minmax(0, 2fr)",
          gap: 20,
        }}
      >
        {/* LEFT: camera — keep a stable aspect box so video never stretches */}
        <div
          style={{
            borderRadius: 24,
            overflow: "hidden",
            background: "#020617",
            position: "relative",
            // ensure a stable tall portrait area (works well on iPad)
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            // new: force aspect ratio (portrait). fallback minHeight for older browsers.
            aspectRatio: "3 / 4",
            minHeight: 560,
            maxHeight: 980,
            width: "100%",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transformOrigin: "center",
              }}
            />
          </div>

          {/* dark inner frame (visual) */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              boxSizing: "border-box",
              pointerEvents: "none",
              // subtle inner border to show safe area — won't affect layout
              boxShadow:
                "inset 0 0 0 48px rgba(15,23,42,0.7), inset 0 0 40px rgba(0,0,0,0.25)",
              borderRadius: 24,
            }}
          />

          {/* countdown overlay */}
          {countdown !== null && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: "rgba(0,0,0,0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "clamp(64px, 12vw, 120px)",
                fontWeight: 800,
                color: "#ffffff",
                zIndex: 10,
                userSelect: "none",
              }}
            >
              {countdown}
            </div>
          )}

          <div
            style={{
              position: "absolute",
              left: 16,
              bottom: 16,
              padding: "6px 12px",
              borderRadius: 999,
              background: "rgba(15,23,42,0.85)",
              color: "#e5e7eb",
              fontSize: 12,
            }}
          >
            mac photobooth · capture
          </div>
        </div>

        {/* RIGHT: controls + strip preview */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 26, color: "#0f172a" }}>
              Capture your strip
            </h2>
            <p style={{ marginTop: 6, fontSize: 13, color: "#64748b" }}>
              The booth will capture 3 photos. Each shot appears in the strip
              preview below as soon as it is taken.
            </p>
          </div>

          {/* status + error */}
          <div
            style={{
              padding: 10,
              borderRadius: 14,
              background: "#e0f2fe",
              color: "#0f172a",
              fontSize: 13,
            }}
          >
            {status}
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

          {/* buttons */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              onClick={handleCaptureStrip}
              disabled={!isReady || isCapturing}
              style={{
                padding: "16px 24px",
                borderRadius: 999,
                border: "none",
                fontSize: 18,
                fontWeight: 700,
                cursor: !isReady || isCapturing ? "default" : "pointer",
                background:
                  !isReady || isCapturing
                    ? "#cbd5e1"
                    : "linear-gradient(135deg,#111827,#1d4ed8,#38bdf8)",
                color: !isReady || isCapturing ? "#64748b" : "#f9fafb",
                boxShadow:
                  !isReady || isCapturing
                    ? "none"
                    : "0 14px 50px rgba(37,99,235,0.4)",
              }}
            >
              {isCapturing ? "Capturing..." : "Capture 3 Photos"}
            </button>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={handleRetake}
                disabled={isCapturing || filledCount === 0}
                style={{
                  flex: 1,
                  padding: "14px 16px",
                  borderRadius: 999,
                  border: "none",
                  background: filledCount === 0 ? "#e5e7eb" : "#fee2e2",
                  color: filledCount === 0 ? "#9ca3af" : "#b91c1c",
                  fontSize: 16,
                  cursor:
                    filledCount === 0 || isCapturing ? "default" : "pointer",
                }}
              >
                Retake all
              </button>

              <button
                onClick={handleBack}
                disabled={isCapturing}
                style={{
                  flex: 1,
                  padding: "14px 16px",
                  borderRadius: 999,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: 16,
                  cursor: isCapturing ? "default" : "pointer",
                }}
              >
                Back to payment
              </button>
            </div>

            <button
              onClick={handleNext}
              disabled={filledCount < 3 || isCapturing}
              style={{
                marginTop: 4,
                padding: "14px 20px",
                borderRadius: 999,
                border: "none",
                fontSize: 16,
                fontWeight: 600,
                cursor:
                  filledCount < 3 || isCapturing ? "default" : "pointer",
                background:
                  filledCount < 3 || isCapturing ? "#e5e7eb" : "#22c55e",
                color: filledCount < 3 || isCapturing ? "#9ca3af" : "#022c22",
              }}
            >
              Continue to edit
            </button>
          </div>

          {/* strip preview */}
          <div
            style={{
              marginTop: 8,
              padding: 12,
              borderRadius: 18,
              background: "#ffffff",
              border: "1px solid #e2e8f0",
            }}
          >
            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 8 }}>
              Strip preview
            </div>

            <div
              style={{
                width: 140,
                margin: "0 auto",
                borderRadius: 20,
                padding: 10,
                background: "#f9fafb",
                boxShadow: "0 10px 30px rgba(15,23,42,0.12)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
                // keep fixed visual height so loading images don't push layout
                height: 120,
                alignItems: "stretch",
              }}
            >
              {slots.map((index) => {
                const src = photosArray[index];
                return (
                  <div
                    key={index}
                    style={{
                      height: 28, // fixed thumbnail height
                      borderRadius: 8,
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
                        alt={"slot-" + (index + 1)}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                        }}
                      />
                    ) : (
                      <span style={{ fontSize: 11, color: "#9ca3af" }}>
                        Empty
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}