import React from "react";
import ReactDOM from "react-dom/client";
import {
  client,
  useConfig,
  useElementData,
  useElementColumns,
} from "@sigmacomputing/plugin";
import MekkoChart from "./MekkoChart";

// ── Editor panel configuration (module scope, like the official samples) ──

client.config.configureEditorPanel([
  {
    name: "source",
    type: "element",
  },
  {
    name: "categoryColumn",
    type: "column",
    label: "Category (Column Width)",
    source: "source",
    allowMultiple: false,
  },
  {
    name: "segmentColumn",
    type: "column",
    label: "Segment (Stack)",
    source: "source",
    allowMultiple: false,
  },
  {
    name: "widthMeasure",
    type: "column",
    label: "Width Measure",
    source: "source",
    allowMultiple: false,
  },
  {
    name: "heightMeasure",
    type: "column",
    label: "Height Measure",
    source: "source",
    allowMultiple: false,
  },
  {
    name: "title",
    type: "text",
    label: "Chart Title",
    defaultValue: "",
  },
  {
    name: "showLabels",
    type: "toggle",
    label: "Show Labels",
    defaultValue: true,
  },
  {
    name: "showTooltip",
    type: "toggle",
    label: "Show Tooltip",
    defaultValue: true,
  },
  {
    name: "colorScheme",
    type: "dropdown",
    label: "Color Scheme",
    values: ["sigma", "pastel", "bold", "mono"],
    defaultValue: "sigma",
  },
]);

// ── App component ──────────────────────────────────────────────────

function App() {
  const config = useConfig();

  // Pass config.source (the actual element ID) — NOT the string "source"
  const sigmaData = useElementData(config.source);
  const sigmaColumns = useElementColumns(config.source);

  const { categoryColumn, segmentColumn, widthMeasure, heightMeasure } = config;

  // Resolve column names for tooltip labels
  const categoryColName =
    categoryColumn && sigmaColumns?.[categoryColumn]?.name || "Category";
  const segmentColName =
    segmentColumn && sigmaColumns?.[segmentColumn]?.name || "Segment";
  const widthColName =
    widthMeasure && sigmaColumns?.[widthMeasure]?.name || "Width";
  const heightColName =
    heightMeasure && sigmaColumns?.[heightMeasure]?.name || "Height";

  // Transform Sigma's columnar data { colId: [v1, v2, ...] } into row objects
  const data = React.useMemo(() => {
    if (
      !categoryColumn ||
      !segmentColumn ||
      !widthMeasure ||
      !heightMeasure ||
      !sigmaData ||
      !Object.keys(sigmaData).length
    ) {
      return [];
    }

    const catValues = sigmaData[categoryColumn];
    const segValues = sigmaData[segmentColumn];
    const widthValues = sigmaData[widthMeasure];
    const heightValues = sigmaData[heightMeasure];

    if (!catValues || !segValues || !widthValues || !heightValues) {
      return [];
    }

    const rowCount = catValues.length;
    const rows: Record<string, any>[] = [];

    for (let i = 0; i < rowCount; i++) {
      rows.push({
        category: catValues[i],
        segment: segValues[i],
        width: Number(widthValues[i]) || 0,
        height: Number(heightValues[i]) || 0,
      });
    }

    return rows;
  }, [sigmaData, categoryColumn, segmentColumn, widthMeasure, heightMeasure]);

  // Show placeholder if not fully configured
  if (!categoryColumn || !segmentColumn || !widthMeasure || !heightMeasure) {
    return (
      <div style={placeholderStyle}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "32px", marginBottom: "8px" }}>📊</div>
          <div style={{ fontWeight: 500, marginBottom: "4px" }}>Mekko Chart</div>
          <div>Select a data source and configure columns</div>
          <div>in the editor panel to get started.</div>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div style={placeholderStyle}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "32px", marginBottom: "8px" }}>📊</div>
          <div>Loading data...</div>
        </div>
      </div>
    );
  }

  return (
    <MekkoChart
      data={data}
      categoryColumn="category"
      segmentColumn="segment"
      widthMeasure="width"
      heightMeasure="height"
      categoryLabel={categoryColName}
      segmentLabel={segmentColName}
      widthLabel={widthColName}
      heightLabel={heightColName}
      showLabels={config?.showLabels ?? true}
      showTooltip={config?.showTooltip ?? true}
      colorScheme={config?.colorScheme || "sigma"}
      title={config?.title || ""}
    />
  );
}

const placeholderStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  height: "100%",
  color: "#94a3b8",
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: "14px",
};

// ── Mount (no Provider needed — official samples don't use one) ────

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
