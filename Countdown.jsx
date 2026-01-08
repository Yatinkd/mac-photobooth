import React, { useEffect, useState } from "react";

/**
 * Countdown page
 * - Uses options.timer (0 / 3 / 5)
 * - Full-screen 3..2..1 style display
 * - After timer -> goes to "capture"
 * - Skip button to jump immediately
 */
export default function Countdown({ nav, options }) {
  const startSeconds = Number(
    options && typeof options.timer === "number" ? options.timer : 3
  );

  const [seconds, setSeconds] = useState(startSeconds);

  useEffect(() => {
    // If timer is 0, just go straight to capture
    if (startSeconds <= 0) {
      nav.go("capture");
      return;
    }

    setSeconds(startSeconds);

    const id = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          nav.go("capture");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [startSeconds, nav]);

  function skipNow() {
    nav.go("capture");
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background:
          "radial-gradient(circle at top,#1e293b,#020617 55%,#000000 100%)",
        color: "#e5e7eb",
      }}
    >
      <div
        style={{
          fontSize: 120,
          fontWeight: 800,
          letterSpacing: 4,
          marginBottom: 8,
        }}
      >
        {seconds > 0 ? seconds : ""}
      </div>
      <div style={{ fontSize: 18, opacity: 0.85, marginBottom: 24 }}>
        Get ready… photos will be taken automatically.
      </div>

      <button
        onClick={skipNow}
        style={{
          padding: "10px 20px",
          borderRadius: 999,
          border: "none",
          cursor: "pointer",
          background:
            "linear-gradient(90deg,#7c3aed,#06b6d4)",
          color: "#020617",
          fontWeight: 600,
        }}
      >
        Skip → Capture now
      </button>
    </div>
  );
}
