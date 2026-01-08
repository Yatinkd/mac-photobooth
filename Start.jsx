// src/pages/Start.jsx
import React from "react";

export default function Start({ nav, options }) {
  const goNext = () => {
    if (nav && typeof nav.go === "function") {
      nav.go("options");
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f5f5f7",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      {/* Outer shell */}
      <div
        style={{
          width: "100%",
          maxWidth: 980,
          background: "#ffffff",
          borderRadius: 32,
          boxShadow: "0 30px 90px rgba(15,23,42,0.12)",
          padding: 28,
          display: "grid",
          gridTemplateColumns: "minmax(0, 7fr) minmax(0, 5fr)",
          gap: 28,
        }}
      >
        {/* LEFT – brand + copy + CTA */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          {/* Brand bar */}
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 15,
                  background:
                    "linear-gradient(135deg,#111827,#1d4ed8,#38bdf8)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#010d19ff",
                  fontWeight: 700,
                  fontSize: 20,
                  letterSpacing: 1,
                }}
              >
                M
              </div>
              <div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 22,
                    letterSpacing: 1,
                    color: "#000409ff",
                    textTransform: "uppercase",
                  }}
                >
                  mac photobooth
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: "#64748b",
                    marginTop: 2,
                  }}
                >
                  iPad-ready • instant photo strips
                </div>
              </div>
            </div>
          </div>

          {/* Hero text */}
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 34,
                lineHeight: 1.15,
                color: "#020617",
              }}
            >
              The fastest way to print
              <br />
              beautiful 2×6&quot; photo strips.
            </h1>
            <p
              style={{
                marginTop: 12,
                fontSize: 14,
                color: "#6b7280",
                maxWidth: 420,
              }}
            >
              mac photobooth runs on your iPad kiosk. Guests tap once, pay with
              a QR code, pose for three photos, and walk away with a lab-style
              strip in seconds.
            </p>
          </div>

          {/* Session info pills */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 8,
              marginTop: 4,
            }}
          >
            {[
              "3 poses",
              "UPI / QR payment",
              "2×6\" print ready",
              "Auto collage",
            ].map((label) => (
              <div
                key={label}
                style={{
                  fontSize: 11,
                  padding: "6px 10px",
                  borderRadius: 999,
                  background: "#f1f5f9",
                  color: "#475569",
                  border: "1px solid #e2e8f0",
                }}
              >
                {label}
              </div>
            ))}
          </div>

          {/* CTA area */}
          <div
            style={{
              display: "flex",
              gap: 10,
              marginTop: 10,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              onClick={goNext}
              style={{
                padding: "12px 24px",
                borderRadius: 999,
                border: "none",
                background:
                  "linear-gradient(135deg,#111827,#1d4ed8,#38bdf8)",
                color: "#f9fafb",
                fontWeight: 600,
                fontSize: 14,
                cursor: "pointer",
                boxShadow: "0 18px 45px rgba(37,99,235,0.35)",
              }}
            >
              Start photobooth session
            </button>

            <span
              style={{
                fontSize: 12,
                color: "#9ca3af",
              }}
            >
              Designed for touch – full screen on iPad.
            </span>
          </div>
        </div>

        {/* RIGHT – strip mock + subtle frame */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 210,
              height: 600,
              borderRadius: 30,
              background: "#f9fafb",
              boxShadow: "0 20px 55px rgba(15,23,42,0.18)",
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  background: "#ffffff",
                  borderRadius: 18,
                  marginBottom: i < 2 ? 10 : 0,
                  border: "1px solid #e5e7eb",
                  overflow: "hidden",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(145deg,#e5e7eb,#dbeafe,#fef9c3)",
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    backgroundImage:
                      "radial-gradient(circle at 15% 0%, rgba(59,130,246,0.35), transparent 60%)",
                    opacity: 0.6,
                  }}
                />
              </div>
            ))}
            <div
              style={{
                textAlign: "center",
                fontSize: 11,
                color: "#94a3b8",
                marginTop: 8,
              }}
            >
              mac photobooth · sample strip
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}