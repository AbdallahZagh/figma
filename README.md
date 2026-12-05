# Figma Local MCP Bridge (v2)

A local bridge connecting AI agents (MCP stdio clients or HTTP tools) to **Figma Desktop** over WebSocket (`ws://localhost:3030`) and HTTP (`http://localhost:3030`), exposing **92** tools (including aliases) for reading, building, styling, prototyping, auditing, and exporting Figma designs.

## Repository Structure

```text
figma-plugin/
  manifest.json      # Figma Desktop plugin manifest (connects to ws://localhost:3030)
  code.ts / code.js  # Plugin sandbox logic
  ui.html            # Plugin UI with exponential-backoff auto-reconnect
  package.json       # Build script (stamps PLUGIN_BUILD_TIME and runs tsc)
mcp-server/
  src/index.ts       # MCP stdio server + Express HTTP/WebSocket bridge on :3030
  dist/index.js      # Compiled server entry point
  figma-cli.mjs      # Optional quick CLI (health, vars, context, shot)
```

---

## Getting Started

1. **Install & Build**:

   ```bash
   # Build the Figma plugin
   cd figma-plugin
   npm install
   npm run build

   # Build and start the MCP / HTTP bridge server
   cd ../mcp-server
   npm install
   npm run build
   npm start
   ```

   *(Note: If an MCP client such as Antigravity launches `mcp-server/dist/index.js` automatically via `mcp_config.json`, do not run `npm start` separately or port `3030` will conflict.)*

2. **Load the Plugin in Figma Desktop**:
   - Open Figma Desktop and a design file.
   - Go to **Plugins > Development > Import plugin from manifest...** and select `figma-plugin/manifest.json`.
   - Open **Plugins > Development > Local MCP Bridge**. It connects automatically to `ws://localhost:3030` and shows **Connected**.

3. **Configure an MCP Client (Stdio)**:

   ```json
   {
     "mcpServers": {
       "figma-local": {
         "command": "node",
         "args": ["D:/figma-plugin/mcp-server/dist/index.js"]
       }
     }
   }
   ```

---

## HTTP Endpoints (`http://127.0.0.1:3030`)

- **`GET /health`**: Returns `{ ok, port, figmaConnected, pluginVersion, pluginBuildTime, buildTime, diskCodeJsBuildTime, stalePlugin, toolCount, fileName, currentPage }`.
- **`GET /tools`** *(optional `?query=...` or `?tool=...`)*: Lists registered tools and their JSON schemas.
- **`POST /call`**: Executes any tool directly (`{ "toolName": "...", "args": { ... } }`).
  - Strictly decodes incoming JSON bodies as UTF-8 even if `Content-Type` omits `charset=utf-8` (safe for Arabic/Unicode text).
  - Supports payloads up to **100 MB** (for base64 image uploads).
  - Serializes Figma calls FIFO in Node.js so concurrent HTTP requests never interleave across `await` boundaries.
  - Enforces a **60 s** per-call timeout (`{ "ok": false, "error": "Timeout" }`) with 15 s WebSocket keepalive pings.
  - Returns HTTP `404` `{ "ok": false, "error": "Not found: <id>" }` on missing IDs in `get_node`, `update_nodes`, `delete_nodes`, `delete_page`, `delete_style`, `delete_variable`, and `delete_variable_collection` without mutating or deleting other items (`delete_nodes` also includes per-ID `not_found` statuses in `results`).

```bash
curl http://127.0.0.1:3030/health
curl "http://127.0.0.1:3030/tools?query=text"
```

```json
{ "toolName": "help", "args": { "query": "text" } }
```

*(Alias: `list_tools`.)*

---

## Tool Reference & Examples

### 1. Pages & Canvas
Tools: `list_pages`, `create_page`, `set_current_page`, `rename_page`, `delete_page`, `reorder_pages`, `set_page_background`.
`create_nodes`, `create_node_from_svg`, and `create_instance` accept an optional `pageId`. `delete_page` on the only remaining page refuses immediately with `{ "ok": false, "error": "Cannot delete the only page" }`.

```json
{ "toolName": "create_page", "args": { "name": "Design System" } }
```
```json
{ "toolName": "set_current_page", "args": { "name": "Design System" } }
```
```json
{ "toolName": "rename_page", "args": { "pageId": "1:0", "name": "Design System v2" } }
```
```json
{ "toolName": "reorder_pages", "args": { "pageId": "1:0", "index": 0 } }
```
```json
{ "toolName": "set_page_background", "args": { "pageId": "1:0", "color": "#0F172A" } }
```
```json
{ "toolName": "delete_page", "args": { "pageId": "1:0" } }
```

---

### 2. Inspect, Search & Fonts
Tools: `get_node`, `get_design_context`, `find_nodes`, `select_nodes` (alias `zoom_to_nodes`), `list_available_fonts`, `check_fonts`, `list_variables`, `list_styles`, `list_components`, `get_variable_defs`.

`get_node` supports `depth` and returns `boundVariables`, `fillStyleId`, `strokeStyleId`, `textStyleId`, `effectStyleId`, `gridStyleId`, `layoutGrow`, `layoutAlign`, `strokesIncludedInLayout`, `itemReverseZIndex`, `numberOfFixedChildren`, `scrollBehavior`, and on `TEXT` nodes `textAlignHorizontal`, `textAlignVertical`, `textAutoResize`, `paragraphIndent`, and `paragraphSpacing`.

```json
{ "toolName": "find_nodes", "args": { "query": "Card", "types": ["FRAME"], "limit": 20 } }
```
```json
{ "toolName": "select_nodes", "args": { "nodeIds": ["1:2"] } }
```
```json
{ "toolName": "list_available_fonts", "args": { "query": "Arabic" } }
```
```json
{
  "toolName": "check_fonts",
  "args": {
    "fonts": [
      { "family": "Inter", "style": "Bold" },
      { "family": "Noto Sans Arabic", "style": "Regular" }
    ]
  }
}
```
```json
{ "toolName": "list_variables", "args": { "collectionId": "VariableCollectionId:1:2" } }
```
```json
{ "toolName": "list_styles", "args": { "type": "TEXT" } }
```
```json
{ "toolName": "list_components", "args": { "pageId": "1:0" } }
```

---

### 3. Creating & Updating Nodes (`create_nodes`, `update_nodes`)
Aliases: `generate_figma_design` → `create_nodes`.
Supported node types: `FRAME`, `COMPONENT`, `RECTANGLE`, `ELLIPSE`, `LINE`, `VECTOR`, `TEXT`.
`create_nodes` returns per-node `warnings` rather than aborting the whole tree if an optional property fails.

#### Layout Props (`create_nodes` & `update_nodes`)
- `layoutMode` (`NONE|HORIZONTAL|VERTICAL`), `layoutWrap` (`WRAP|NO_WRAP`), `itemSpacing` (`0` works), `counterAxisSpacing`
- `padding` (number or `{ top, right, bottom, left }`, `0` works) or individual `paddingTop`, `paddingRight`, `paddingBottom`, `paddingLeft`
- `primaryAxisAlignItems`, `counterAxisAlignItems`, `primaryAxisSizingMode`, `counterAxisSizingMode`
- Post-append child sizing/alignment: `layoutSizingHorizontal` / `layoutSizingVertical` (`FIXED|HUG|FILL`), `layoutGrow` (`0|1`), `layoutAlign` (`INHERIT|STRETCH|MIN|CENTER|MAX`), `layoutPositioning` (`AUTO|ABSOLUTE`)
- Container props: `clipsContent`, `strokesIncludedInLayout`, `itemReverseZIndex`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`, `constraints`, `layoutGrids`, `gridStyleId`, `isMask`

```json
{
  "toolName": "create_nodes",
  "args": {
    "node": {
      "type": "FRAME",
      "name": "Row",
      "width": 600,
      "height": 120,
      "layoutMode": "HORIZONTAL",
      "padding": 16,
      "itemSpacing": 12,
      "strokesIncludedInLayout": true,
      "itemReverseZIndex": false,
      "stroke": "#CBD5E1",
      "strokeWeight": 2,
      "children": [
        { "type": "RECTANGLE", "name": "Fixed", "width": 120, "height": 80, "fill": "#3B82F6" },
        { "type": "RECTANGLE", "name": "Flex", "width": 50, "height": 80, "layoutGrow": 1, "layoutAlign": "STRETCH", "fill": "#10B981" }
      ]
    }
  }
}
```

#### Paint, Stroke, Corner, Effect & Layer Props (`create_nodes` & `update_nodes`)
- `fills` / `fill`: hex string, `"none"` or `[]` (no fill), or paint array: `SOLID`, `GRADIENT_LINEAR` / `GRADIENT_RADIAL` (`stops: [{ position, color }]`, `angle` in degrees), `IMAGE` (`imageHash`, `scaleMode`)
- `strokes` / `stroke`, `strokeWeight`, `strokeAlign` (`INSIDE|OUTSIDE|CENTER`), `dashPattern`, `strokeTopWeight`, `strokeRightWeight`, `strokeBottomWeight`, `strokeLeftWeight`
- `cornerRadius`, `topLeftRadius`, `topRightRadius`, `bottomLeftRadius`, `bottomRightRadius`
- `effects`: `[{ type: "DROP_SHADOW"|"INNER_SHADOW"|"LAYER_BLUR"|"BACKGROUND_BLUR", color, offset: { x, y }, radius, spread, visible }]`
- Layer & styles: `opacity`, `blendMode`, `rotation`, `visible`, `locked`, `fillStyleId`, `effectStyleId`, `textStyleId`, `gridStyleId`

```json
{
  "toolName": "update_nodes",
  "args": {
    "patches": [
      {
        "id": "1:2",
        "fills": [
          {
            "type": "GRADIENT_LINEAR",
            "angle": 135,
            "stops": [
              { "position": 0, "color": "#6366F1" },
              { "position": 1, "color": "#EC4899" }
            ]
          }
        ],
        "effects": [
          { "type": "DROP_SHADOW", "color": "#0F172A33", "offset": { "x": 0, "y": 12 }, "radius": 24, "spread": 0 }
        ],
        "topLeftRadius": 16,
        "topRightRadius": 16
      }
    ]
  }
}
```

#### `LINE`, `VECTOR` & `COMPONENT` Nodes

```json
{
  "toolName": "create_nodes",
  "args": {
    "node": {
      "type": "COMPONENT",
      "name": "Icon Button",
      "layoutMode": "HORIZONTAL",
      "padding": 12,
      "itemSpacing": 8,
      "fill": "#111827",
      "cornerRadius": 8,
      "children": [
        { "type": "VECTOR", "name": "Arrow", "path": "M 0 6 L 12 6 M 7 1 L 12 6 L 7 11", "stroke": "#FFFFFF", "strokeWeight": 2, "fill": "none" },
        { "type": "LINE", "name": "Divider", "width": 16, "stroke": "#4B5563", "strokeWeight": 1 }
      ]
    }
  }
}
```

#### Rich Text & Ranges (`TEXT`, `set_text_ranges`)
Supports `fontName` (`{ family, style }`), `fontSize`, `lineHeight` (number = `PIXELS`, or `{ value, unit: "PIXELS"|"PERCENT"|"AUTO" }`), `letterSpacing` (number = `PERCENT`, or `{ value, unit }`), `textAlignHorizontal`, `textAlignVertical`, `textAutoResize` (defaults to `"HEIGHT"` when `width` is given), `textCase`, `textDecoration`, `paragraphSpacing`, `paragraphIndent`, `hyperlink`, `listOptions`, `maxLines`, `textTruncation`, and `leadingTrim`.

```json
{
  "toolName": "set_text_ranges",
  "args": {
    "nodeId": "12:3",
    "ranges": [
      { "start": 0, "end": 4, "fontName": { "family": "Inter", "style": "Bold" }, "fills": "#1D4ED8" },
      { "start": 5, "end": 14, "textDecoration": "UNDERLINE", "hyperlink": { "type": "URL", "value": "https://figma.com" } }
    ]
  }
}
```

> **Arabic / RTL (`textDirection`) note:** Figma's Plugin API automatically enables RTL text shaping and bidirectional layout when Arabic characters (e.g., `Noto Sans Arabic` or `IBM Plex Sans Arabic`) are assigned to `characters`, without exposing a separate writable `textDirection` property on `TextNode`. Set `textAlignHorizontal: "RIGHT"` for right-aligned Arabic paragraphs and verify fonts first with `check_fonts`.

---

### 4. Structure & Node Operations
Tools: `delete_nodes`, `duplicate_nodes`, `reorder_nodes`, `move_nodes` (alias `reparent`), `group_nodes`, `ungroup_nodes`, `create_section`, `boolean_operation`, `flatten_nodes`, `clone_to`, `set_auto_layout`, `wrap_in_auto_layout`, `create_node_from_svg`.

```json
{ "toolName": "move_nodes", "args": { "nodeIds": ["12:1", "12:2"], "parentId": "15:0", "index": 0 } }
```
```json
{ "toolName": "group_nodes", "args": { "nodeIds": ["12:1", "12:2"], "name": "Header Group" } }
```
```json
{ "toolName": "ungroup_nodes", "args": { "groupId": "13:0" } }
```
```json
{ "toolName": "create_section", "args": { "pageId": "1:0", "name": "Components", "x": 0, "y": 0, "width": 1200, "height": 800 } }
```
```json
{ "toolName": "boolean_operation", "args": { "nodeIds": ["12:1", "12:2"], "op": "SUBTRACT", "name": "Cutout" } }
```
```json
{ "toolName": "flatten_nodes", "args": { "nodeIds": ["12:1", "12:2"], "name": "Flattened Icon" } }
```
```json
{ "toolName": "clone_to", "args": { "nodeId": "12:1", "pageId": "1:0", "x": 500, "y": 100 } }
```
```json
{ "toolName": "create_node_from_svg", "args": { "svg": "<svg><circle cx='50' cy='50' r='40' fill='red'/></svg>" } }
```

---

### 5. Images
Tools: `upload_image`, `set_image_fill`, `create_image_node`, `list_images`.
All upload tools accept `filePath` (read by the Node server), `url` (downloaded by the server), `base64`, or an existing `imageHash`, plus `scaleMode` (`FILL|FIT|CROP|TILE`), `imageTransform`, `rotation`, and `filters` (`{ exposure, contrast, saturation, temperature, tint, highlights, shadows }`).

```json
{ "toolName": "upload_image", "args": { "filePath": "D:/figma-plugin/assets/photo.png" } }
```
```json
{
  "toolName": "create_image_node",
  "args": {
    "pageId": "1:0",
    "filePath": "D:/figma-plugin/assets/photo.png",
    "width": 400,
    "height": 260,
    "scaleMode": "FILL",
    "filters": { "contrast": 0.15, "saturation": -0.1 }
  }
}
```

---

### 6. Components & Instances
Tools: `create_component`, `ensure_variants`, `create_component_set` (alias `combine_as_variants`), `add_component_property`, `edit_component_property`, `delete_component_property`, `link_component_property`, `set_component_description`, `create_instance`, `swap_instance`, `detach_instance`, `set_instance_properties`, `reset_instance_overrides`, `get_main_component`.

```json
{ "toolName": "create_component_set", "args": { "componentIds": ["10:1", "10:2"], "name": "Button" } }
```
```json
{ "toolName": "add_component_property", "args": { "componentId": "10:1", "name": "Label", "type": "TEXT", "defaultValue": "Submit" } }
```
```json
{ "toolName": "edit_component_property", "args": { "componentId": "10:1", "propertyName": "Label", "defaultValue": "Continue" } }
```
```json
{ "toolName": "delete_component_property", "args": { "componentId": "10:1", "propertyName": "Disabled" } }
```
```json
{ "toolName": "link_component_property", "args": { "componentId": "10:1", "nodeId": "10:2", "field": "characters", "propertyName": "Label" } }
```
```json
{ "toolName": "set_component_description", "args": { "componentId": "10:1", "description": "Primary CTA", "documentationLinks": ["https://design.example.com/button"] } }
```
```json
{
  "toolName": "create_instance",
  "args": {
    "componentId": "10:1",
    "pageId": "1:0",
    "x": 40,
    "y": 40,
    "overrides": { "Title": { "characters": "Updated", "fills": "#1D4ED8" }, "Badge": { "visible": false } }
  }
}
```
```json
{ "toolName": "set_instance_properties", "args": { "instanceId": "20:1", "properties": { "Label": "Contact us" } } }
```
```json
{ "toolName": "reset_instance_overrides", "args": { "instanceId": "20:1" } }
```
```json
{ "toolName": "get_main_component", "args": { "instanceId": "20:1" } }
```

---

### 7. Variables & Styles
Variable tools: `create_variable_collection`, `delete_variable_collection`, `add_variable_mode`, `rename_variable_mode`, `create_variable`, `delete_variable`, `rename_variable`, `set_variable_value`, `set_explicit_mode`, `set_variable_scopes`, `set_variable_code_syntax`, `bind_variable`.
Style tools: `create_paint_style`, `create_grid_style`, `create_text_style`, `update_text_style`, `create_effect_style`, `update_effect_style`, `rename_style`, `delete_style`.

`create_variable` and `set_variable_value` accept hex colors (`"#2563EB"`) and aliases (`{ "alias": "<variableId>" }`). `bind_variable` supports `fills`, `strokes`, `opacity`, `strokeWeight`, `strokeTopWeight`..`strokeLeftWeight`, `itemSpacing`/`gap`, `padding`/`paddingTop`..`paddingLeft`, `cornerRadius`, `topLeftRadius`..`bottomRightRadius`, `width`, `height`, `minWidth`, `maxWidth`, `fontSize`, `lineHeight`, and `letterSpacing`.

```json
{ "toolName": "add_variable_mode", "args": { "collectionId": "VariableCollectionId:1:2", "name": "Dark" } }
```
```json
{ "toolName": "rename_variable_mode", "args": { "collectionId": "VariableCollectionId:1:2", "oldName": "Mode 1", "name": "Light" } }
```
```json
{ "toolName": "create_variable", "args": { "collectionId": "VariableCollectionId:1:2", "name": "semantic/bg", "resolvedType": "COLOR", "valuesByMode": { "Light": { "alias": "VariableID:1:1" } } } }
```
```json
{ "toolName": "set_variable_value", "args": { "variableId": "VariableID:1:4", "mode": "Dark", "value": { "alias": "VariableID:1:3" } } }
```
```json
{ "toolName": "rename_variable", "args": { "variableId": "VariableID:1:3", "name": "color/brand/primary" } }
```
```json
{ "toolName": "delete_variable", "args": { "variableId": "VariableID:1:3" } }
```
```json
{ "toolName": "delete_variable_collection", "args": { "collectionId": "VariableCollectionId:1:2" } }
```
```json
{ "toolName": "set_explicit_mode", "args": { "nodeId": "10:1", "collectionId": "VariableCollectionId:1:2", "mode": "Dark" } }
```
```json
{ "toolName": "set_variable_scopes", "args": { "variableId": "VariableID:1:3", "scopes": ["FRAME_FILL", "SHAPE_FILL"] } }
```
```json
{ "toolName": "set_variable_code_syntax", "args": { "variableId": "VariableID:1:3", "platform": "WEB", "value": "var(--color-navy-900)" } }
```
```json
{
  "toolName": "create_paint_style",
  "args": {
    "name": "Brand / Gradient",
    "paints": [{ "type": "GRADIENT_LINEAR", "angle": 90, "stops": [{ "position": 0, "color": "#2563EB" }, { "position": 1, "color": "#7C3AED" }] }]
  }
}
```
```json
{
  "toolName": "create_grid_style",
  "args": {
    "name": "Desktop / 12-Col",
    "layoutGrids": [{ "pattern": "COLUMNS", "count": 12, "gutterSize": 24, "offset": 32, "alignment": "STRETCH", "color": "#FF00001A" }]
  }
}
```
```json
{ "toolName": "update_text_style", "args": { "styleId": "S:12345,", "fontSize": 18, "lineHeight": 28 } }
```
```json
{
  "toolName": "update_effect_style",
  "args": {
    "styleId": "S:67890,",
    "effects": [{ "type": "DROP_SHADOW", "color": "#00000033", "offset": { "x": 0, "y": 8 }, "radius": 20, "spread": 0 }]
  }
}
```
```json
{ "toolName": "rename_style", "args": { "styleId": "S:12345,", "name": "Heading / H1" } }
```
```json
{ "toolName": "delete_style", "args": { "styleId": "S:12345," } }
```

---

### 8. Prototyping
Tools: `get_reactions`, `set_reactions`, `set_prototype_start` (alias `set_flow_starting_point`).
Frames support `scrollBehavior` (`SCROLLS|FIXED|STICKY_SCROLLS`) and `overflowDirection` (`NONE|HORIZONTAL|VERTICAL|BOTH`). When Figma's Plugin API rejects writing `node.scrollBehavior`, the bridge automatically falls back to `parent.numberOfFixedChildren` (plus `layoutPositioning: "ABSOLUTE"` inside auto-layout) so headers remain fixed in Present mode, or falls back to `pluginData` + warning if both fail.

`set_reactions` supports `OVERLAY`, `SCROLL_TO`, `BACK`, `OPEN_URL`, `ON_HOVER`, `WHILE_HOVERING`, `AFTER_TIMEOUT`, `MOUSE_ENTER`, and `MOUSE_LEAVE`.

> **Overlay properties note:** `overlayPositionType`, `overlayBackground`, and `overlayBackgroundInteraction` are read-only in Figma's Plugin API and cannot be set programmatically; `set_reactions` returns a warning if passed and they must be configured by hand in Figma's Prototype panel.

```json
{
  "toolName": "set_reactions",
  "args": {
    "nodeId": "10:5",
    "reactions": [
      {
        "trigger": { "type": "ON_CLICK" },
        "actions": [{ "type": "OVERLAY", "destinationId": "10:9", "transition": null }]
      }
    ]
  }
}
```

---

### 9. Dev Handoff, QA, Export & Batching
Tools: `add_annotation`, `set_dev_status`, `set_plugin_data`, `get_plugin_data`, `export_css`, `lint`, `contrast_check`, `get_screenshot`, `export_image`, `export_page_overview`, `run_commands`.

- `export_image` accepts `savePath` for single exports or `{ nodeIds, format, scale, saveDir }` for batch exports to disk.
- `run_commands` accepts `"stopOnError": false`, resolves `"$0.rootId"`, `"$1.createdIds[2]"`, and `"$prev.rootId"`, and returns per-command `timings` and `totalDurationMs`.

```json
{ "toolName": "add_annotation", "args": { "nodeId": "10:5", "label": "Use primary token", "properties": ["fills", "cornerRadius"] } }
```
```json
{ "toolName": "set_dev_status", "args": { "nodeId": "10:5", "status": "READY_FOR_DEV" } }
```
```json
{ "toolName": "set_plugin_data", "args": { "nodeId": "10:5", "key": "cmsField", "value": "hero_title" } }
```
```json
{ "toolName": "get_plugin_data", "args": { "nodeId": "10:5", "key": "cmsField" } }
```
```json
{ "toolName": "export_css", "args": { "nodeId": "10:5" } }
```
```json
{ "toolName": "lint", "args": { "nodeId": "10:5" } }
```
```json
{ "toolName": "contrast_check", "args": { "nodeId": "10:5" } }
```
```json
{ "toolName": "export_page_overview", "args": { "pageId": "1:0", "scale": 1, "savePath": "D:/figma-plugin/exports/overview.png" } }
```
```json
{
  "toolName": "run_commands",
  "args": {
    "stopOnError": false,
    "commands": [
      { "tool": "create_page", "args": { "name": "Batch Page" } },
      { "tool": "create_nodes", "args": { "pageId": "$prev.pageId", "node": { "type": "FRAME", "name": "Hero", "width": 400, "height": 200, "fill": "#111827" } } },
      { "tool": "export_image", "args": { "nodeId": "$prev.rootId", "format": "PNG", "savePath": "D:/figma-plugin/exports/hero.png" } }
    ]
  }
}
```

---

## Figma Starter Plan Limits

- **Max 3 pages per file:** `create_page` fails once a Starter file already has 3 pages.
- **1 mode per variable collection:** Multi-mode collections (such as Light/Dark or LTR/RTL) are unavailable on Starter (`add_variable_mode` fails); create separate collections instead (e.g., `Tokens/Light` and `Tokens/Dark`).
- **Dev Mode annotations & `set_dev_status`:** May fail on Starter depending on file permissions/plan.
- When Figma rejects an operation due to a plan restriction, the bridge prefixes the error with `Figma Starter plan limit: ...` so it is clearly distinguished from plugin bugs.
