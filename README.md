# Figma MCP Bridge

A complete bridge connecting local AI agents (like Antigravity) to Figma Desktop via the Model Context Protocol (MCP).

## Getting Started

1. **Start the MCP Server**:
   ```bash
   cd mcp-server
   npm install
   npm start
   ```
   *(Note: If you use Antigravity, the IDE will start this automatically based on your `mcp_config.json`. Do not run `npm start` manually if you are using the IDE's built-in MCP integration, to avoid port 3030 conflicts).*

2. **Open the Figma Plugin**:
   - In Figma Desktop, go to **Plugins > Development > Import plugin from manifest...**
   - Select `figma-plugin/manifest.json`.
   - The plugin UI will open and automatically connect to `ws://localhost:3030`.

3. **Configure Antigravity**:
   Add this to your `~/.gemini/config/mcp_config.json`:
   ```json
   {
     "mcpServers": {
       "figma-local": {
         "command": "node",
         "args": ["/absolute/path/to/figma-plugin/mcp-server/dist/index.js"]
       }
     }
   }
   ```

## Example HTTP Usage

You can bypass the MCP protocol and hit the HTTP endpoint directly:

```bash
# Check health
curl http://localhost:3030/health

# Create a UI component
curl -X POST http://localhost:3030/call \
  -H "Content-Type: application/json" \
  -d '{
    "toolName": "create_nodes",
    "args": {
      "node": {
        "type": "FRAME",
        "name": "Generated UI",
        "width": 300,
        "height": 200,
        "layoutMode": "VERTICAL",
        "fill": "#F0FAFF",
        "children": [
          {
            "type": "TEXT",
            "characters": "Hello World",
            "fill": "#000000"
          }
        ]
      }
    }
  }'
```

## Phase 2: Animation & Media

The plugin now supports prototype animations and media (SVG/images):

### Prototype Animations
Create a smart animate transition between variants or frames:
```json
{
  "toolName": "set_reactions",
  "args": {
    "nodeId": "1:2",
    "reactions": [
      {
        "trigger": { "type": "ON_CLICK" },
        "actions": [
          { 
            "type": "NODE", 
            "destinationId": "1:3", 
            "navigation": "NAVIGATE", 
            "transition": { "type": "SMART_ANIMATE", "easing": { "type": "EASE_OUT" }, "duration": 0.3 }
          }
        ]
      }
    ]
  }
}
```
*(Note: Smart Animate requires `ensure_variants` on component sets to work reliably).*

### SVG Generation
```json
{
  "toolName": "create_node_from_svg",
  "args": {
    "svg": "<svg><circle cx='50' cy='50' r='40' fill='red'/></svg>"
  }
}
```

### Media Usage
- `set_image_fill`: Send `base64` (with or without `data:image/png;base64,` prefix) to assign an image. Returns an `imageHash`.
- `export_image`: Export any node to `PNG`, `JPG`, `SVG`, or `PDF`. Returns a Base64 string and mimeType.

## Phase 3: Agent UX & Power Tools

The bridge also includes power tools for design systems and automated workflows:

### Search & UX
- `find_nodes`: Search nodes by substring or type (`{ query: "Sign up", types: ["FRAME"] }`).
- `select_nodes`: Select and zoom to nodes (`{ nodeIds: ["1:2"] }`).

### Prototypes
- `set_prototype_start`: Mark a frame as the prototype flow starting point (`{ frameId: "1:2", name: "Main Flow" }`).

### Components
- `create_component`: Turn a node into a component (`{ nodeId: "1:2" }`).
- `create_instance`: Create an instance of a component (`{ componentId: "1:3", parentId: "1:2", x: 100, y: 100 }`).
- `swap_instance`: Swap an instance to another component (`{ instanceId: "1:4", componentId: "2:5" }`).
- `detach_instance`: Detach an instance into standard frames (`{ instanceId: "1:4" }`).

### Variables
- `create_variable_collection`: ` { name: "Colors", modes: ["Light", "Dark"] } `
- `create_variable`: ` { collectionId: "...", name: "Primary", resolvedType: "COLOR", valuesByMode: { "Light": {r:1, g:0, b:0}, "Dark": {r:0.5, g:0, b:0} } } `
- `bind_variable`: Bind to fills/strokes ` { nodeId: "1:2", field: "fills", variableId: "..." } `

### Auto-layout
- `set_auto_layout`: ` { nodeId: "1:2", layoutMode: "HORIZONTAL", padding: 16, itemSpacing: 8 } `
- `wrap_in_auto_layout`: ` { nodeIds: ["1:3", "1:4"], layoutMode: "VERTICAL" } `
