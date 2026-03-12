import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

// ── Color palettes ─────────────────────────────────────────────────

const COLOR_SCHEMES: Record<string, readonly string[]> = {
  sigma: ["#4C78A8", "#F58518", "#E45756", "#72B7B2", "#54A24B", "#EECA3B", "#B279A2", "#FF9DA6"],
  pastel: ["#A8D8EA", "#AA96DA", "#FCBAD3", "#FFFFD2", "#B5EAD7", "#FFD3B6", "#C7CEEA", "#E2F0CB"],
  bold: ["#E63946", "#457B9D", "#1D3557", "#F4A261", "#2A9D8F", "#264653", "#E76F51", "#A8DADC"],
  mono: ["#1a1a2e", "#16213e", "#0f3460", "#533483", "#e94560", "#7c73e6", "#44446b", "#3a3a5c"],
};

// ── Types ──────────────────────────────────────────────────────────

interface MekkoProps {
  data: Record<string, any>[];
  categoryColumn: string;
  segmentColumn: string;
  widthMeasure: string;
  heightMeasure: string;
  /** Human-readable labels for tooltips (from Sigma column names) */
  categoryLabel?: string;
  segmentLabel?: string;
  widthLabel?: string;
  heightLabel?: string;
  showLabels: boolean;
  showTooltip: boolean;
  colorScheme: string;
  title: string;
}

interface ProcessedCategory {
  name: string;
  totalWidth: number;
  normalizedWidth: number;
  xOffset: number;
  segments: ProcessedSegment[];
}

interface ProcessedSegment {
  name: string;
  value: number;
  normalizedHeight: number;
  yOffset: number;
  category: string;
  rawWidth: number;
  rawHeight: number;
}

// ── Data processing ────────────────────────────────────────────────

function processData(
  data: Record<string, any>[],
  categoryCol: string,
  segmentCol: string,
  widthMeasure: string,
  heightMeasure: string
): { categories: ProcessedCategory[]; segments: string[] } {
  // Group by category
  const categoryMap = new Map<string, Map<string, number>>();
  const categoryWidths = new Map<string, number>();
  const allSegments = new Set<string>();

  for (const row of data) {
    const cat = String(row[categoryCol] ?? "Unknown");
    const seg = String(row[segmentCol] ?? "Unknown");
    const w = Number(row[widthMeasure]) || 0;
    const h = Number(row[heightMeasure]) || 0;

    allSegments.add(seg);

    if (!categoryMap.has(cat)) categoryMap.set(cat, new Map());
    categoryMap.get(cat)!.set(seg, (categoryMap.get(cat)!.get(seg) || 0) + h);

    // Width is the same for all segments in a category (use first/max)
    categoryWidths.set(cat, w);
  }

  const totalWidth = Array.from(categoryWidths.values()).reduce((a, b) => a + b, 0);
  const gap = 0.02; // 2% gap between columns
  const totalGap = gap * (categoryMap.size - 1);
  const availableWidth = 1 - totalGap;

  let xOffset = 0;
  const categories: ProcessedCategory[] = [];

  for (const [catName, segMap] of categoryMap) {
    const rawWidth = categoryWidths.get(catName) || 0;
    const normalizedWidth = totalWidth > 0 ? (rawWidth / totalWidth) * availableWidth : availableWidth / categoryMap.size;

    const totalHeight = Array.from(segMap.values()).reduce((a, b) => a + b, 0);
    let yOffset = 0;
    const segments: ProcessedSegment[] = [];

    for (const [segName, value] of segMap) {
      const normalizedHeight = totalHeight > 0 ? value / totalHeight : 0;
      segments.push({
        name: segName,
        value,
        normalizedHeight,
        yOffset,
        category: catName,
        rawWidth,
        rawHeight: value,
      });
      yOffset += normalizedHeight;
    }

    categories.push({
      name: catName,
      totalWidth: rawWidth,
      normalizedWidth,
      xOffset,
      segments,
    });

    xOffset += normalizedWidth + gap;
  }

  return { categories, segments: Array.from(allSegments) };
}

// ── Component ──────────────────────────────────────────────────────

export default function MekkoChart({
  data,
  categoryColumn,
  segmentColumn,
  widthMeasure,
  heightMeasure,
  categoryLabel,
  segmentLabel,
  widthLabel,
  heightLabel,
  showLabels,
  showTooltip,
  colorScheme,
  title,
}: MekkoProps) {
  const wLabel = widthLabel || widthMeasure;
  const hLabel = heightLabel || heightMeasure;
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 500 });

  // Resize observer
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) {
        setDimensions({ width, height });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Draw chart
  useEffect(() => {
    if (!svgRef.current || !data.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: title ? 40 : 16, right: 20, bottom: 60, left: 50 };
    const chartW = dimensions.width - margin.left - margin.right;
    const chartH = dimensions.height - margin.top - margin.bottom;

    if (chartW <= 0 || chartH <= 0) return;

    const { categories, segments } = processData(data, categoryColumn, segmentColumn, widthMeasure, heightMeasure);
    const colors = COLOR_SCHEMES[colorScheme] || COLOR_SCHEMES.sigma;
    const colorScale = d3.scaleOrdinal<string>().domain(segments).range(colors);

    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    // Title
    if (title) {
      svg
        .append("text")
        .attr("x", dimensions.width / 2)
        .attr("y", 24)
        .attr("text-anchor", "middle")
        .attr("font-size", "15px")
        .attr("font-weight", "600")
        .attr("fill", "#1e293b")
        .text(title);
    }

    // Tooltip
    const tooltip = d3.select(tooltipRef.current);

    // Draw columns
    for (const cat of categories) {
      const colX = cat.xOffset * chartW;
      const colW = cat.normalizedWidth * chartW;

      for (const seg of cat.segments) {
        const segY = seg.yOffset * chartH;
        const segH = seg.normalizedHeight * chartH;

        const rect = g
          .append("rect")
          .attr("x", colX)
          .attr("y", segY)
          .attr("width", Math.max(colW - 1, 0))
          .attr("height", Math.max(segH - 1, 0))
          .attr("fill", colorScale(seg.name) as string)
          .attr("rx", 2)
          .attr("stroke", "#fff")
          .attr("stroke-width", 1)
          .style("cursor", "pointer")
          .style("transition", "opacity 0.15s");

        if (showTooltip) {
          rect
            .on("mouseenter", function (event) {
              d3.select(this).style("opacity", 0.8);
              tooltip
                .style("opacity", 1)
                .html(
                  `<div style="font-weight:600;margin-bottom:4px">${seg.category} — ${seg.name}</div>` +
                    `<div>${wLabel}: <b>${seg.rawWidth.toLocaleString()}</b></div>` +
                    `<div>${hLabel}: <b>${seg.rawHeight.toLocaleString()}</b></div>` +
                    `<div style="color:#64748b;font-size:11px;margin-top:2px">${(seg.normalizedHeight * 100).toFixed(1)}% of column</div>`
                );
            })
            .on("mousemove", function (event) {
              const [mx, my] = d3.pointer(event, containerRef.current);
              tooltip
                .style("left", `${mx + 14}px`)
                .style("top", `${my - 14}px`);
            })
            .on("mouseleave", function () {
              d3.select(this).style("opacity", 1);
              tooltip.style("opacity", 0);
            });
        }

        // Segment labels
        if (showLabels && segH > 18 && colW > 36) {
          g.append("text")
            .attr("x", colX + colW / 2)
            .attr("y", segY + segH / 2)
            .attr("text-anchor", "middle")
            .attr("dominant-baseline", "central")
            .attr("font-size", Math.min(12, colW / 6, segH / 2.5) + "px")
            .attr("fill", "#fff")
            .attr("pointer-events", "none")
            .attr("font-weight", "500")
            .text(seg.name);
        }
      }

      // Category label on X axis
      g.append("text")
        .attr("x", colX + colW / 2)
        .attr("y", chartH + 16)
        .attr("text-anchor", "middle")
        .attr("font-size", "11px")
        .attr("fill", "#475569")
        .text(cat.name);

      // Width value below category label
      g.append("text")
        .attr("x", colX + colW / 2)
        .attr("y", chartH + 30)
        .attr("text-anchor", "middle")
        .attr("font-size", "10px")
        .attr("fill", "#94a3b8")
        .text(`${cat.totalWidth.toLocaleString()}`);
    }

    // Y-axis (percentage)
    const yScale = d3.scaleLinear().domain([0, 100]).range([chartH, 0]);
    const yAxis = d3.axisLeft(yScale).ticks(5).tickFormat((d) => `${d}%`);
    g.append("g")
      .call(yAxis)
      .selectAll("text")
      .attr("font-size", "10px")
      .attr("fill", "#64748b");
    g.selectAll(".domain").attr("stroke", "#e2e8f0");
    g.selectAll(".tick line").attr("stroke", "#e2e8f0");

    // Legend
    const legendG = svg
      .append("g")
      .attr("transform", `translate(${margin.left}, ${dimensions.height - 18})`);

    let legendX = 0;
    for (const seg of segments) {
      const item = legendG.append("g").attr("transform", `translate(${legendX}, 0)`);
      item.append("rect").attr("width", 10).attr("height", 10).attr("rx", 2).attr("fill", colorScale(seg) as string);
      const label = item
        .append("text")
        .attr("x", 14)
        .attr("y", 9)
        .attr("font-size", "11px")
        .attr("fill", "#475569")
        .text(seg);
      legendX += 14 + (label.node()?.getComputedTextLength() || seg.length * 7) + 16;
    }
  }, [data, categoryColumn, segmentColumn, widthMeasure, heightMeasure, showLabels, showTooltip, colorScheme, title, dimensions]);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <svg ref={svgRef} width={dimensions.width} height={dimensions.height} />
      <div
        ref={tooltipRef}
        style={{
          position: "absolute",
          opacity: 0,
          pointerEvents: "none",
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
          padding: "8px 12px",
          fontSize: "12px",
          color: "#1e293b",
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          zIndex: 10,
          whiteSpace: "nowrap",
          transition: "opacity 0.15s",
        }}
      />
    </div>
  );
}
