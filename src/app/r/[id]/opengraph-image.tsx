import { ImageResponse } from "next/og";
import { getRepository } from "@/lib/reports/repository";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Burnline report";

function money(value: number): string {
  return value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

/**
 * The share image. Rendered on request from the stored report, so the number on
 * the card is the number in the report and nothing has to be kept in sync.
 */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const stored = await getRepository().getReport(id);
  const monthly = stored?.snapshot.monthlySavings ?? 0;
  const current = stored?.snapshot.currentMonthlyCost ?? 0;
  const optimised = stored?.snapshot.optimisedMonthlyCost ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f6f5f2",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 24, letterSpacing: 6, color: "#525252" }}>BURNLINE</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 30, color: "#404040" }}>This LLM stack could save</div>
          <div style={{ display: "flex", fontSize: 150, fontWeight: 700, color: "#c2410c", lineHeight: 1 }}>
            {money(monthly)}
          </div>
          <div style={{ display: "flex", fontSize: 36, color: "#171717" }}>a month</div>
        </div>
        <div style={{ display: "flex", gap: 48, fontSize: 28, color: "#404040" }}>
          <div style={{ display: "flex" }}>Today {money(current)}/mo</div>
          <div style={{ display: "flex" }}>Optimised {money(optimised)}/mo</div>
          <div style={{ display: "flex" }}>Priced from published rates</div>
        </div>
      </div>
    ),
    size,
  );
}
