// src/pages/Options.jsx
import React from "react";

export default function Options({ nav, options, setOptions }) {
  const update = (field, value) => {
    setOptions({ ...options, [field]: value });
  };

  return (
    <div
      style={{
        width: "100%",
        display: "flex",
        justifyContent: "center",
        padding: "40px 20px",
        background: "#f1f5f9", // soft neutral gray
        minHeight: "100vh",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 760,
          background: "#fafafa", // card background
          borderRadius: 28,
          padding: 32,
          boxShadow: "0 20px 80px rgba(0,0,0,0.12)",
        }}
      >
        {/* Header */}
        <div
          style={{
            marginBottom: 30,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <div>
            <h2 style={{ fontSize: 34, margin: 0, color: "#0f172a" }}>
              Choose session settings
            </h2>
            <p style={{ marginTop: 6, fontSize: 14, color: "#64748b" }}>
              Customize your mac photobooth experience.
            </p>
          </div>

          <span style={{ fontSize: 12, color: "#94a3b8" }}>Step 2 of 4</span>
        </div>

        {/* Form grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
          }}
        >
          {/* Copies */}
          <div>
            <label style={{ fontSize: 16, fontWeight: 600, color: "#1e293b" }}>
              Copies
            </label>
            <select
              value={options.copies}
              onChange={(e) => update("copies", Number(e.target.value))}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: 14,
                marginTop: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 18,
              }}
            >
              <option value={1}>1 Copy</option>
              <option value={2}>2 Copies</option>
            </select>
          </div>

          {/* Color Mode */}
          <div>
            <label style={{ fontSize: 16, fontWeight: 600, color: "#1e293b" }}>
              Color mode
            </label>
            <select
              value={options.mode}
              onChange={(e) => update("mode", e.target.value)}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: 14,
                marginTop: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 18,
              }}
            >
              <option value="color">Color</option>
              <option value="bw">Black & White</option>
            </select>
          </div>

          {/* Layout */}
          <div>
            <label style={{ fontSize: 16, fontWeight: 600, color: "#1e293b" }}>
              Layout
            </label>
            <select
              value={options.layout}
              onChange={(e) => update("layout", e.target.value)}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: 14,
                marginTop: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 18,
              }}
            >
              <option value="single">Single Photo</option>
              <option value="strip3">3-Photo Strip</option>
              <option value="grid2x2">2×2 Grid</option>
            </select>
          </div>

          {/* Timer */}
          <div>
            <label style={{ fontSize: 16, fontWeight: 600, color: "#1e293b" }}>
              Timer
            </label>
            <select
              value={options.timer}
              onChange={(e) => update("timer", Number(e.target.value))}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: 14,
                marginTop: 10,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 18,
              }}
            >
              <option value={0}>No Timer</option>
              <option value={3}>3 Seconds</option>
              <option value={5}>5 Seconds</option>
            </select>
          </div>
        </div>

        {/* Buttons */}
        <div
          style={{
            marginTop: 36,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <button
            onClick={() => nav.go("start")}
            style={{
              padding: "16px 22px",
              fontSize: 18,
              borderRadius: 999,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#475569",
            }}
          >
            ← Back
          </button>

          <button
            onClick={() => nav.go("payment")}
            style={{
              padding: "16px 28px",
              fontSize: 20,
              fontWeight: 700,
              borderRadius: 999,
              background: "linear-gradient(90deg,#1e3a8a,#1d4ed8,#60a5fa)",
              border: "none",
              color: "white",
              boxShadow: "0 12px 50px rgba(37,99,235,0.45)",
            }}
          >
            Continue →
          </button>
        </div>
      </div>
    </div>
  );
}