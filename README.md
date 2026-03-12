# Sigma Mekko Chart Plugin

A Marimekko (Mekko) chart custom plugin for Sigma Computing. Column widths represent one measure (e.g., total revenue) while stacked segment heights represent another (e.g., market share %).

## Quick Start

```bash
npm install
npm start        # Dev server on http://localhost:3000
npm run build    # Production build → build/
```

## Connecting to Sigma

### Development
1. Admin enables Dev Playground: **Administration > Account > Custom Plugins**
2. Run `npm start`
3. In a workbook, add a Custom Plugin element
4. Redirect it to `http://localhost:3000`

### Production
1. `npm run build`
2. Deploy `build/` to Vercel, Netlify, or any static host
3. Register the HTTPS URL in **Administration > Custom Plugins > Register New Plugin**

## Swapping in the Real Sigma SDK

The project uses `src/sigma-sdk.ts` as a mock for standalone previewing. To connect to real workbook data:

1. Install the SDK:
   ```bash
   npm install @sigmacomputing/plugin-sdk
   ```

2. In `src/App.tsx`, change the import:
   ```typescript
   // Before (mock):
   import { useConfig, useElementData } from "./sigma-sdk";
   // After (real):
   import { useConfig, useElementData } from "@sigmacomputing/plugin-sdk";
   ```

3. The editor panel config in `src/config.ts` documents the intended configuration — wire it into the SDK's `configureEditorPanel()` call.

## Editor Panel Options

| Option | Type | Description |
|--------|------|-------------|
| Data Source | Element Selector | Workbook element with the data |
| Category | Column Selector | X-axis groups (column widths) |
| Segment | Column Selector | Stacked segments within columns |
| Width Measure | Column Selector | Numeric — determines column width |
| Height Measure | Column Selector | Numeric — determines segment height |
| Title | Text | Chart title |
| Show Labels | Toggle | Show segment names inside bars |
| Show Tooltip | Toggle | Hover tooltip with details |
| Color Scheme | Dropdown | sigma, pastel, bold, or monochrome |

## Data Shape

The plugin expects flat tabular data with at least 4 columns:

| market | product | revenue | marketShare |
|--------|---------|---------|-------------|
| North America | Software | 420 | 35 |
| North America | Hardware | 420 | 28 |
| Europe | Software | 310 | 30 |
| ... | ... | ... | ... |

- **Category column** (market): groups into variable-width columns
- **Segment column** (product): stacks within each column
- **Width measure** (revenue): same for all rows in a category — controls column width
- **Height measure** (marketShare): controls each segment's height proportion
