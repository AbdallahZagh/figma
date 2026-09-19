import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import http from 'http';
const app = express();
app.use(express.json({ limit: '50mb' }));
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
let figmaWs = null;
let messageIdCounter = 1;
const pendingRequests = new Map();
wss.on('connection', (ws) => {
    console.error('[MCP] Figma Plugin connected via WebSocket');
    figmaWs = ws;
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message.toString());
            if (data.messageId && pendingRequests.has(data.messageId)) {
                const { resolve, reject } = pendingRequests.get(data.messageId);
                pendingRequests.delete(data.messageId);
                if (data.error)
                    reject(new Error(data.error));
                else
                    resolve(data.result);
            }
        }
        catch (err) {
            console.error('[MCP] Error parsing message from Figma:', err);
        }
    });
    ws.on('close', () => {
        console.error('[MCP] Figma Plugin disconnected');
        if (figmaWs === ws)
            figmaWs = null;
    });
});
async function callFigma(toolName, args) {
    if (!figmaWs || figmaWs.readyState !== WebSocket.OPEN) {
        throw new Error('Figma plugin is not connected. Please open the plugin in Figma.');
    }
    const messageId = messageIdCounter++;
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            if (pendingRequests.has(messageId)) {
                pendingRequests.delete(messageId);
                reject(new Error(`Timeout waiting for Figma to respond to ${toolName}`));
            }
        }, 60000);
        pendingRequests.set(messageId, {
            resolve: (val) => {
                clearTimeout(timeout);
                resolve(val);
            },
            reject: (err) => {
                clearTimeout(timeout);
                reject(err);
            },
        });
        figmaWs.send(JSON.stringify({ messageId, toolName, args }));
    });
}
app.get('/health', (_req, res) => {
    res.json({
        ok: true,
        port: 3030,
        figmaConnected: !!(figmaWs && figmaWs.readyState === WebSocket.OPEN),
    });
});
app.post('/call', async (req, res) => {
    let toolName = req.body?.toolName ?? req.body?.name;
    const args = req.body?.args ?? {};
    if (!toolName) {
        res.status(400).json({ error: 'toolName required' });
        return;
    }
    // Alias support for HTTP too
    if (toolName === 'generate_figma_design') {
        toolName = 'create_nodes';
    }
    try {
        if (toolName === 'run_commands') {
            const results = [];
            for (const cmd of (args.commands || [])) {
                const actualTool = cmd.tool === 'generate_figma_design' ? 'create_nodes' : cmd.tool;
                const res = await callFigma(actualTool, cmd.args || {});
                results.push(res);
            }
            res.json({ ok: true, result: results });
        }
        else {
            const result = await callFigma(toolName, args);
            res.json({ ok: true, result });
        }
    }
    catch (error) {
        res.status(500).json({ ok: false, error: error.message || String(error) });
    }
});
const mcpServer = new Server({ name: 'figma-mcp-alternative', version: '1.0.0' }, { capabilities: { tools: {} } });
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [
        {
            name: 'list_pages',
            description: 'List all pages and top-level frames in the document.',
            inputSchema: { type: 'object', properties: {} },
        },
        {
            name: 'get_node',
            description: 'Get deep sanitized structure of a node by ID or name.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    nodeName: { type: 'string' },
                    depth: { type: 'number', description: 'Max depth (default 6)' }
                }
            }
        },
        {
            name: 'get_design_context',
            description: 'Read the layout, styles, and text of a node or selection.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    nodeName: { type: 'string' }
                },
            },
        },
        {
            name: 'get_variable_defs',
            description: 'Read design tokens (variables, local paint/text styles).',
            inputSchema: { type: 'object', properties: {} },
        },
        {
            name: 'create_nodes',
            description: 'Draw new UI elements from a JSON tree.',
            inputSchema: {
                type: 'object',
                properties: {
                    parentId: { type: 'string', description: 'ID of parent node. If omitted, appends to currentPage' },
                    node: { type: 'object', description: 'JSON node definition (type, width, height, fills, etc.)' },
                },
                required: ['node'],
            },
        },
        {
            name: 'generate_figma_design',
            description: 'Alias for create_nodes. Draw new UI elements from a JSON tree.',
            inputSchema: {
                type: 'object',
                properties: {
                    parentId: { type: 'string' },
                    node: { type: 'object' },
                },
                required: ['node'],
            },
        },
        {
            name: 'update_nodes',
            description: 'Patch properties of existing nodes.',
            inputSchema: {
                type: 'object',
                properties: {
                    patches: {
                        type: 'array',
                        items: { type: 'object' },
                        description: 'Array of objects, each containing an id and properties to update'
                    }
                },
                required: ['patches']
            }
        },
        {
            name: 'delete_nodes',
            description: 'Delete nodes by ID.',
            inputSchema: {
                type: 'object',
                properties: {
                    ids: { type: 'array', items: { type: 'string' } }
                },
                required: ['ids']
            }
        },
        {
            name: 'duplicate_nodes',
            description: 'Duplicate nodes by ID.',
            inputSchema: {
                type: 'object',
                properties: {
                    ids: { type: 'array', items: { type: 'string' } }
                },
                required: ['ids']
            }
        },
        {
            name: 'get_screenshot',
            description: 'Capture a PNG image of a node or selection.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    nodeName: { type: 'string' }
                },
            },
        },
        {
            name: 'run_commands',
            description: 'Run multiple tool calls sequentially in one batch.',
            inputSchema: {
                type: 'object',
                properties: {
                    commands: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                tool: { type: 'string' },
                                args: { type: 'object' }
                            },
                            required: ['tool']
                        }
                    }
                },
                required: ['commands']
            }
        },
        {
            name: 'get_reactions',
            description: 'Get prototype interactions and animations from a node.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    nodeName: { type: 'string' }
                }
            }
        },
        {
            name: 'set_reactions',
            description: 'Set prototype interactions (Smart Animate, Dissolve, etc.) on a node.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    reactions: { type: 'array', items: { type: 'object' } }
                },
                required: ['nodeId', 'reactions']
            }
        },
        {
            name: 'ensure_variants',
            description: 'Combine frames into a Component Set for Smart Animate variants.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeIds: { type: 'array', items: { type: 'string' } },
                    propertyName: { type: 'string', description: 'Name of the variant property (default: State)' },
                    variantNames: { type: 'array', items: { type: 'string' } }
                },
                required: ['nodeIds']
            }
        },
        {
            name: 'export_image',
            description: 'Export a node as an image or vector (PNG, JPG, SVG, PDF).',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    nodeName: { type: 'string' },
                    format: { type: 'string', description: 'PNG, JPG, SVG, or PDF' },
                    scale: { type: 'number', description: 'Export scale (default 1)' }
                }
            }
        },
        {
            name: 'list_images',
            description: 'Scan a node or selection for image fills.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    nodeName: { type: 'string' }
                }
            }
        },
        {
            name: 'set_image_fill',
            description: 'Upload a base64 image or use an imageHash to fill a node.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    base64: { type: 'string', description: 'Raw base64 or data URI' },
                    imageHash: { type: 'string' },
                    scaleMode: { type: 'string', description: 'FILL, FIT, CROP, TILE' }
                },
                required: ['nodeId']
            }
        },
        {
            name: 'create_node_from_svg',
            description: 'Create a Figma node from an SVG string.',
            inputSchema: {
                type: 'object',
                properties: {
                    svg: { type: 'string' },
                    parentId: { type: 'string' }
                },
                required: ['svg']
            }
        },
        {
            name: 'create_instance',
            description: 'Create an instance of a ComponentNode.',
            inputSchema: {
                type: 'object',
                properties: {
                    componentId: { type: 'string' },
                    parentId: { type: 'string' },
                    x: { type: 'number' },
                    y: { type: 'number' }
                },
                required: ['componentId']
            }
        },
        {
            name: 'set_prototype_start',
            description: 'Set a prototype flow starting point on a frame.',
            inputSchema: {
                type: 'object',
                properties: {
                    frameId: { type: 'string' },
                    name: { type: 'string' }
                },
                required: ['frameId']
            }
        },
        {
            name: 'set_flow_starting_point',
            description: 'Alias for set_prototype_start.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    name: { type: 'string' }
                },
                required: ['nodeId']
            }
        },
        {
            name: 'find_nodes',
            description: 'Search for nodes by name or type.',
            inputSchema: {
                type: 'object',
                properties: {
                    query: { type: 'string' },
                    types: { type: 'array', items: { type: 'string' } },
                    pageId: { type: 'string' },
                    allPages: { type: 'boolean' },
                    selectionOnly: { type: 'boolean' },
                    limit: { type: 'number' }
                }
            }
        },
        {
            name: 'select_nodes',
            description: 'Select nodes in Figma and zoom to them.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeIds: { type: 'array', items: { type: 'string' } }
                },
                required: ['nodeIds']
            }
        },
        {
            name: 'zoom_to_nodes',
            description: 'Alias for select_nodes.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeIds: { type: 'array', items: { type: 'string' } }
                },
                required: ['nodeIds']
            }
        },
        {
            name: 'create_variable_collection',
            description: 'Create a Figma variable collection.',
            inputSchema: {
                type: 'object',
                properties: {
                    name: { type: 'string' },
                    modes: { type: 'array', items: { type: 'string' } }
                },
                required: ['name']
            }
        },
        {
            name: 'create_variable',
            description: 'Create a Figma variable in a collection.',
            inputSchema: {
                type: 'object',
                properties: {
                    collectionId: { type: 'string' },
                    name: { type: 'string' },
                    resolvedType: { type: 'string', enum: ['COLOR', 'FLOAT', 'STRING', 'BOOLEAN'] },
                    valuesByMode: { type: 'object' }
                },
                required: ['collectionId', 'name', 'resolvedType', 'valuesByMode']
            }
        },
        {
            name: 'bind_variable',
            description: 'Bind a variable to a node field (e.g. fills).',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    field: { type: 'string' },
                    variableId: { type: 'string' }
                },
                required: ['nodeId', 'field', 'variableId']
            }
        },
        {
            name: 'create_component',
            description: 'Create a component from a node.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' }
                }
            }
        },
        {
            name: 'swap_instance',
            description: 'Swap an instance to a different component.',
            inputSchema: {
                type: 'object',
                properties: {
                    instanceId: { type: 'string' },
                    componentId: { type: 'string' }
                },
                required: ['instanceId', 'componentId']
            }
        },
        {
            name: 'detach_instance',
            description: 'Detach a component instance into a standard frame.',
            inputSchema: {
                type: 'object',
                properties: {
                    instanceId: { type: 'string' }
                },
                required: ['instanceId']
            }
        },
        {
            name: 'set_auto_layout',
            description: 'Set or update auto-layout properties on a node.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeId: { type: 'string' },
                    layoutMode: { type: 'string', enum: ['HORIZONTAL', 'VERTICAL', 'NONE'] },
                    itemSpacing: { type: 'number' },
                    padding: { type: 'number' },
                    primaryAxisAlignItems: { type: 'string' },
                    counterAxisAlignItems: { type: 'string' },
                    layoutSizingHorizontal: { type: 'string' },
                    layoutSizingVertical: { type: 'string' }
                },
                required: ['nodeId', 'layoutMode']
            }
        },
        {
            name: 'wrap_in_auto_layout',
            description: 'Wrap nodes in a new auto-layout frame.',
            inputSchema: {
                type: 'object',
                properties: {
                    nodeIds: { type: 'array', items: { type: 'string' } },
                    layoutMode: { type: 'string', enum: ['HORIZONTAL', 'VERTICAL'] }
                },
                required: ['nodeIds']
            }
        }
    ],
}));
mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
    let { name, arguments: args } = request.params;
    // Aliases
    if (name === 'generate_figma_design') {
        name = 'create_nodes';
    }
    try {
        if (name === 'run_commands') {
            const commands = args?.commands || [];
            const results = [];
            for (const cmd of commands) {
                const actualTool = cmd.tool === 'generate_figma_design' ? 'create_nodes' : cmd.tool;
                const res = await callFigma(actualTool, cmd.args || {});
                results.push(res);
            }
            return { content: [{ type: 'text', text: JSON.stringify(results, null, 2) }] };
        }
        else {
            const result = await callFigma(name, args || {});
            return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
        }
    }
    catch (error) {
        return {
            isError: true,
            content: [{ type: 'text', text: `Error calling Figma tool ${name}: ${error.message}` }],
        };
    }
});
async function run() {
    server.listen(3030, () => {
        console.error('[MCP] WebSocket + HTTP listening on http://localhost:3030 (ws://localhost:3030)');
    });
    if (!process.stdin.isTTY) {
        const transport = new StdioServerTransport();
        await mcpServer.connect(transport);
        console.error('[MCP] Stdio server connected');
    }
    else {
        console.error('[MCP] TTY mode — HTTP /health and /call ready (no stdio MCP)');
    }
}
run().catch(console.error);
