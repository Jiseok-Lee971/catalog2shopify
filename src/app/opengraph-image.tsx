import { ImageResponse } from "next/og";

export const alt =
  "CatalogToCSV — turn wholesale PDF catalogs into Shopify-ready CSVs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ROWS = [
  ["Kyoto Ceramic Dripper", "Matte White / 1-2 Cup", "00340-WHT-S", "33.00"],
  ["", "Raw Terracotta / 3-4 Cup", "00340-TER-L", "39.00"],
  ["Alpine Merino Beanie", "Forest Green", "00912-GRN", "34.00"],
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FAF8F4",
          padding: "64px 72px",
          color: "#16181A",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 44,
              height: 54,
              border: "4px solid #17483A",
              borderRadius: 6,
              background: "#FFFFFF",
            }}
          />
          <div style={{ fontSize: 38, fontWeight: 700 }}>CatalogToCSV</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 66,
              fontWeight: 700,
              lineHeight: 1.08,
              letterSpacing: -1.5,
              maxWidth: 1000,
            }}
          >
            Turn wholesale PDF catalogs into Shopify-ready CSVs
          </div>
          <div style={{ fontSize: 30, color: "#3D4246" }}>
            Variants grouped, SKUs kept intact. Free preview, $5.99 per file.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            border: "2px solid #DADBD5",
            borderRadius: 12,
            background: "#FFFFFF",
            fontSize: 22,
          }}
        >
          {ROWS.map((row, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                padding: "12px 20px",
                borderTop: i === 0 ? "none" : "1px solid #EEEEEA",
              }}
            >
              <div style={{ width: 330, fontWeight: 700 }}>{row[0]}</div>
              <div style={{ width: 360, color: "#3D4246" }}>{row[1]}</div>
              <div style={{ width: 240, color: "#17483A" }}>{row[2]}</div>
              <div style={{ flex: 1, textAlign: "right", fontWeight: 700 }}>
                {row[3]}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
