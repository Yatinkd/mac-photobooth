import React, { useRef, useState } from "react";
import Capture from "./Capture";
import Countdown from "./Countdown";

/**
 * CaptureFlow - now shows an explicit "Proceed" button after capturing finishes.
 * - numPhotos: number of photos to capture
 * - timerSeconds: countdown seconds before each shot
 * - onComplete(photos): called only when the user taps Proceed
 */
export default function CaptureFlow({
  numPhotos = 3,
  delayBetweenShots = 600,
  timerSeconds = 3,
  onComplete = () => {}
}) {
  const captureRef = useRef(null);
  const countdownRef = useRef(null);
  const [photos, setPhotos] = useState([]);
  const [running, setRunning] = useState(false);
  const [sequenceDone, setSequenceDone] = useState(false);
  const lastTakenRef = useRef([]); // store last run's photos to send on Proceed

  async function takeSequence() {
    if (!captureRef.current) {
      console.error("Missing captureRef");
      return;
    }
    setRunning(true);
    setSequenceDone(false);
    setPhotos([]);
    lastTakenRef.current = [];

    try {
      const taken = [];
      for (let i = 0; i < numPhotos; i++) {
        const secs = typeof timerSeconds === "number" ? timerSeconds : 3;
        if (countdownRef.current?.start) {
          await countdownRef.current.start(secs);
        } else {
          await new Promise((r) => setTimeout(r, secs * 1000));
        }
        await new Promise((r) => setTimeout(r, 120));
        const dataUrl = await captureRef.current.takePhoto();
        if (dataUrl) {
          taken.push(dataUrl);
          setPhotos((p) => [...p, dataUrl]);
        } else {
          console.warn("takePhoto returned empty at index", i);
        }
        await new Promise((r) => setTimeout(r, delayBetweenShots));
      }
      lastTakenRef.current = taken;
      setSequenceDone(true);
      // DO NOT call onComplete automatically — wait for user to press Proceed
    } catch (err) {
      console.error("Error during capture sequence:", err);
    } finally {
      setRunning(false);
    }
  }

  // Retake All convenience - clears and reruns
  async function retakeAll() {
    if (running) return;
    setPhotos([]);
    setSequenceDone(false);
    lastTakenRef.current = [];
    await new Promise((r) => setTimeout(r, 120));
    await takeSequence();
  }

  function handleProceed() {
    // send the last run's photos to parent
    const imgs = lastTakenRef.current.length ? lastTakenRef.current : photos;
    if (!imgs || imgs.length === 0) {
      console.warn("No photos to proceed with");
      return;
    }
    onComplete(imgs);
  }

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: 980 }}>
      <Capture ref={captureRef} />
      <Countdown ref={countdownRef} />

      <div style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "center" }}>
        <button
          onClick={() => { if (!running) takeSequence(); }}
          disabled={running}
          style={{
            padding: "10px 14px",
            fontSize: 16,
            borderRadius: 8,
            background: running ? "#555" : "#0b84ff",
            color: "#fff",
            border: "none",
            cursor: running ? "default" : "pointer"
          }}
        >
          {running ? `Taking photos... (${photos.length}/${numPhotos})` : "Start sequence"}
        </button>

        <button
          onClick={retakeAll}
          disabled={running || photos.length === 0}
          style={{
            padding: "8px 12px",
            fontSize: 14,
            borderRadius: 8,
            background: photos.length === 0 ? "#444" : "#222",
            color: "#fff",
            border: "1px solid rgba(255,255,255,0.06)",
            cursor: (running || photos.length === 0) ? "default" : "pointer",
            opacity: (running || photos.length === 0) ? 0.7 : 1
          }}
        >
          Retake all
        </button>

        {/* Proceed: only visible/enabled when a full sequence was run */}
        {sequenceDone && (
          <button
            onClick={handleProceed}
            style={{
              padding: "8px 12px",
              fontSize: 14,
              borderRadius: 8,
              background: "#0bbd6b",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              marginLeft: 6
            }}
          >
            Proceed
          </button>
        )}
      </div>

      <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
        {photos.length === 0 ? (
          <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 14 }}>
            No photos yet — click "Start sequence"
          </div>
        ) : (
          photos.map((p, i) => (
            <div key={i} style={{
              width: 140,
              height: 100,
              borderRadius: 8,
              overflow: "hidden",
              boxShadow: "0 2px 6px rgba(0,0,0,0.4)",
              background: "#000"
            }}>
              <img src={p} alt={'shot-' + i} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
