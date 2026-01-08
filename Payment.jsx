// src/pages/Payment.jsx
import React, { useEffect, useState } from "react";

/**
 * Payment page (mac photobooth UI)
 * - Shows QR
 * - 60s countdown
 * - "I paid — continue" -> goes to countdown
 * - Auto-continue when timer hits 0
 * - "Cancel" -> back to options
 */
export default function Payment({ nav, options }) {
  const [seconds, setSeconds] = useState(60);

  useEffect(() => {
    setSeconds(60);
    const id = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          nav.go("countdown");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [nav]);

  function handleContinue() {
    nav.go("countdown");
  }

  function handleCancel() {
    nav.go("options");
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "40px 20px",
        background: "#f1f5f9", // same as Options
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 900,
          background: "#fafafa",
          borderRadius: 28,
          padding: 28,
          boxShadow: "0 24px 80px rgba(15,23,42,0.2)",
          display: "grid",
          gridTemplateColumns: "minmax(0, 3fr) minmax(0, 2fr)",
          gap: 24,
        }}
      >
        {/* LEFT – QR + timer */}
        <div
          style={{
            textAlign: "center",
            paddingRight: 12,
            borderRight: "1px solid #e2e8f0",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 26,
              color: "#0f172a",
            }}
          >
            Scan to pay
          </h2>
          <p
            style={{
              marginTop: 6,
              fontSize: 13,
              color: "#64748b",
            }}
          >
            Use any UPI app to scan this QR and complete payment.
          </p>

          <div
            style={{
              marginTop: 18,
              display: "inline-block",
              padding: 16,
              borderRadius: 24,
              background: "#ffffff",
              border: "1px solid #e5e7eb",
            }}
          >
            <img
              src="/qr.png"
              alt="UPI QR"
              style={{
                width: 240,
                height: 240,
                objectFit: "contain",
                display: "block",
              }}
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
            <div
              style={{
                fontSize: 12,
                color: "#64748b",
                marginTop: 8,
              }}
            >
              mac photobooth — UPI payment
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              fontSize: 14,
              color: "#0f172a",
            }}
          >
            Time left:{" "}
            <span
              style={{
                fontWeight: 700,
                fontSize: 22,
                padding: "4px 12px",
                borderRadius: 999,
                background: "#e0f2fe",
                color: "#0f172a",
                display: "inline-block",
                minWidth: 70,
              }}
            >
              {seconds}s
            </span>
          </div>
        </div>

        {/* RIGHT – Summary + big buttons */}
        <div
          style={{
            paddingLeft: 12,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 13,
                color: "#94a3b8",
                textTransform: "uppercase",
                letterSpacing: 1,
                marginBottom: 4,
              }}
            >
              Session summary
            </div>
            <div
              style={{
                background: "#ffffff",
                borderRadius: 18,
                padding: 14,
                border: "1px solid #e2e8f0",
                fontSize: 14,
                color: "#0f172a",
              }}
            >
              <div style={{ marginBottom: 4 }}>
                Copies:{" "}
                <strong>{options?.copies != null ? options.copies : 1}</strong>
              </div>
              <div style={{ marginBottom: 4 }}>
                Mode:{" "}
                <strong>
                  {options?.mode === "bw" ? "Black & White" : "Color"}
                </strong>
              </div>
              <div>
                Layout:{" "}
                <strong>
                  {options?.layout === "single"
                    ? "Single photo"
                    : options?.layout === "grid2x2"
                    ? "2×2 grid"
                    : "3-photo strip"}
                </strong>
              </div>
            </div>
          </div>

          {/* Big CTA buttons */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              marginTop: 8,
            }}
          >
            <button
              onClick={handleContinue}
              style={{
                padding: "16px 22px",
                borderRadius: 999,
                border: "none",
                cursor: "pointer",
                background:
                  "linear-gradient(135deg,#22c55e,#16a34a,#4ade80)",
                color: "#022c22",
                fontWeight: 700,
                fontSize: 18,
                boxShadow: "0 14px 45px rgba(22,163,74,0.4)",
              }}
            >
              I paid — continue to camera
            </button>

            <button
              onClick={handleCancel}
              style={{
                padding: "14px 20px",
                borderRadius: 999,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                fontSize: 16,
                cursor: "pointer",
              }}
            >
              Cancel and change options
            </button>
          </div>

          <div
            style={{
              fontSize: 12,
              color: "#94a3b8",
              marginTop: "auto",
            }}
          >
            If you don&apos;t touch anything, mac photobooth will automatically
            move to the capture screen when the timer reaches zero.
          </div>
        </div>
      </div>
    </div>
  );
}