import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CODE_JS_PATH = path.resolve(__dirname, '../../figma-plugin/code.js');
class BridgeError extends Error {
    statusCode;
    results;
    constructor(message, statusCode = 500, results) {
        super(message);
        this.name = 'BridgeError';
        this.statusCode = statusCode;
        if (results)
            this.results = results;
    }
}
const app = express();
app.use(express.raw({ type: '*/*', limit: '100mb' }));
app.use((req, res, next) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (Buffer.isBuffer(req.body)) {
        if (req.body.length === 0) {
            req.body = {};
        }
        else {
            try {
                const text = req.body.toString('utf8');
                req.body = JSON.parse(text);
            }
            catch (_err) {
                res.status(400).json({ ok: false, error: 'Invalid UTF-8 JSON body' });
                return;
            }
        }
    }
    next();
});
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
let figmaWs = null;
let messageIdCounter = 1;
const pendingRequests = new Map();
let pluginMeta = {
    pluginVersion: null,
    pluginBuildTime: null,
    fileName: null,
    currentPage: null,
};
wss.on('connection', (ws) => {
    console.error('[MCP] Figma Plugin connected via WebSocket');
    figmaWs = ws;
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message.toString('utf8'));
            if (data.type === 'pong')
                return;
            if (data.type === 'plugin_hello' || data.type === 'plugin_state') {
                pluginMeta = {
                    pluginVersion: data.pluginVersion ?? pluginMeta.pluginVersion,
                    pluginBuildTime: data.pluginBuildTime ?? pluginMeta.pluginBuildTime,
                    fileName: data.fileName ?? pluginMeta.fileName,
                    currentPage: data.currentPage ?? pluginMeta.currentPage,
                };
                return;
            }
            if (data.messageId && pendingRequests.has(data.messageId)) {
                const { resolve, reject } = pendingRequests.get(data.messageId);
                pendingRequests.delete(data.messageId);
                if (data.error) {
                    const status = data.statusCode || (String(data.error).startsWith('Not found:') ? 404 : 500);
                    reject(new BridgeError(data.error, status, data.results));
                }
                else {
                    resolve(data.result);
                }
            }
        }
        catch (err) {
            console.error('[MCP] Error parsing message from Figma:', err);
        }
    });
    ws.on('close', () => {
        console.error('[MCP] Figma Plugin disconnected');
        if (figmaWs === ws) {
            figmaWs = null;
            for (const [id, pending] of pendingRequests.entries()) {
                pendingRequests.delete(id);
                pending.reject(new Error('Figma plugin WebSocket disconnected while request was in flight.'));
            }
        }
    });
});
// Keepalive ping every 15s so long-running batches never drop the WebSocket
setInterval(() => {
    if (figmaWs && figmaWs.readyState === WebSocket.OPEN) {
        try {
            figmaWs.ping();
            figmaWs.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
        }
        catch (_e) {
            // Ignore transient socket close
        }
    }
}, 15000).unref();
let figmaQueue = Promise.resolve();
let inFlightCount = 0;
function enqueueFigma(fn) {
    inFlightCount++;
    const next = figmaQueue.then(fn, fn);
    figmaQueue = next.then(() => undefined, () => undefined);
    return next.finally(() => {
        inFlightCount--;
    });
}
async function callFigma(toolName, args, timeoutMs = 60000) {
    if (!figmaWs || figmaWs.readyState !== WebSocket.OPEN) {
        throw new BridgeError('Figma plugin is not connected. Please open the plugin in Figma.', 503);
    }
    return enqueueFigma(() => {
        if (!figmaWs || figmaWs.readyState !== WebSocket.OPEN) {
            return Promise.reject(new BridgeError('Figma plugin is not connected. Please open the plugin in Figma.', 503));
        }
        const messageId = messageIdCounter++;
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                if (pendingRequests.has(messageId)) {
                    pendingRequests.delete(messageId);
                    reject(new BridgeError('Timeout', 504));
                }
            }, timeoutMs);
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
    });
}
function resolveRefPath(root, pathExpr) {
    if (!pathExpr)
        return root;
    const tokens = [];
    const tokenRegex = /\.([A-Za-z_]\w*)|\[(\d+)\]/g;
    let match;
    while ((match = tokenRegex.exec(pathExpr)) !== null) {
        if (match[1] !== undefined)
            tokens.push(match[1]);
        else if (match[2] !== undefined)
            tokens.push(Number(match[2]));
    }
    let cur = root;
    for (const t of tokens) {
        if (cur == null)
            return undefined;
        cur = cur[t];
    }
    return cur;
}
function resolveCommandRefs(value, results) {
    if (typeof value === 'string') {
        const fullPrevMatch = value.match(/^\$prev((?:\.[A-Za-z_]\w*|\[\d+\])*)$/);
        if (fullPrevMatch && results.length > 0) {
            const resolved = resolveRefPath(results[results.length - 1], fullPrevMatch[1]);
            if (resolved !== undefined)
                return resolved;
            return value;
        }
        const fullMatch = value.match(/^\$(\d+)((?:\.[A-Za-z_]\w*|\[\d+\])*)$/);
        if (fullMatch) {
            const idx = Number(fullMatch[1]);
            if (idx < results.length) {
                const resolved = resolveRefPath(results[idx], fullMatch[2]);
                if (resolved !== undefined)
                    return resolved;
            }
            return value;
        }
        let replaced = value.replace(/\$prev((?:\.[A-Za-z_]\w*|\[\d+\])+)/g, (full, pathExpr) => {
            if (results.length > 0) {
                const resolved = resolveRefPath(results[results.length - 1], pathExpr);
                if (resolved !== undefined)
                    return String(resolved);
            }
            return full;
        });
        replaced = replaced.replace(/\$(\d+)((?:\.[A-Za-z_]\w*|\[\d+\])+)/g, (full, idxStr, pathExpr) => {
            const idx = Number(idxStr);
            if (idx < results.length) {
                const resolved = resolveRefPath(results[idx], pathExpr);
                if (resolved !== undefined)
                    return String(resolved);
            }
            return full;
        });
        return replaced;
    }
    if (Array.isArray(value)) {
        return value.map((item) => resolveCommandRefs(item, results));
    }
    if (value !== null && typeof value === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(value)) {
            out[k] = resolveCommandRefs(v, results);
        }
        return out;
    }
    return value;
}
async function hydrateImageSource(args) {
    if (args.base64 || args.imageHash)
        return args;
    if (args.filePath) {
        const resolved = path.resolve(String(args.filePath));
        const buf = fs.readFileSync(resolved);
        const { filePath: _fp, ...rest } = args;
        return { ...rest, base64: buf.toString('base64') };
    }
    if (args.url) {
        const resp = await fetch(String(args.url));
        if (!resp.ok) {
            throw new Error(`Failed to fetch image URL (${resp.status}): ${args.url}`);
        }
        const buf = Buffer.from(await resp.arrayBuffer());
        const { url: _u, ...rest } = args;
        return { ...rest, base64: buf.toString('base64') };
    }
    return args;
}
function writeExportFile(savePath, base64, mimeType, filename) {
    const resolvedPath = path.resolve(String(savePath));
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    const buf = Buffer.from(base64, 'base64');
    fs.writeFileSync(resolvedPath, buf);
    return {
        savePath: resolvedPath,
        bytes: buf.length,
        mimeType,
        filename,
    };
}
async function executeRunCommands(args) {
    const commands = args?.commands || [];
    const stopOnError = args?.stopOnError !== false;
    const results = [];
    const timings = [];
    const batchStart = Date.now();
    for (let i = 0; i < commands.length; i++) {
        const cmd = commands[i];
        const cmdTool = cmd.tool || cmd.toolName;
        if (!cmdTool)
            throw new Error('Each command in run_commands must have tool or toolName');
        if (cmdTool === 'run_commands')
            throw new Error('Nested run_commands is not supported');
        const resolvedArgs = resolveCommandRefs(cmd.args || {}, results);
        const t0 = Date.now();
        try {
            const res = await executeTool(cmdTool, resolvedArgs);
            const durationMs = Date.now() - t0;
            results.push(res);
            timings.push({ index: i, tool: cmdTool, durationMs, ok: true });
        }
        catch (err) {
            const durationMs = Date.now() - t0;
            if (stopOnError)
                throw err;
            results.push({ ok: false, error: err.message || String(err), durationMs });
            timings.push({ index: i, tool: cmdTool, durationMs, ok: false });
        }
    }
    return {
        results,
        timings,
        totalDurationMs: Date.now() - batchStart,
    };
}
async function executeTool(rawToolName, args = {}) {
    const toolName = rawToolName === 'generate_figma_design' ? 'create_nodes' : rawToolName;
    if (toolName === 'help' || toolName === 'list_tools' || toolName === 'tools') {
        const toolFilter = args?.tool ? String(args.tool).toLowerCase() : null;
        const queryFilter = args?.query ? String(args.query).toLowerCase() : null;
        let list = TOOLS;
        if (toolFilter) {
            list = TOOLS.filter((t) => t.name.toLowerCase() === toolFilter);
        }
        else if (queryFilter) {
            list = TOOLS.filter((t) => t.name.toLowerCase().includes(queryFilter) ||
                t.description.toLowerCase().includes(queryFilter));
        }
        return {
            bridge: 'Figma Local MCP Bridge v2',
            httpEndpoints: ['GET /health', 'GET /tools', 'POST /call'],
            toolCount: TOOLS.length,
            matchedCount: list.length,
            tools: list,
        };
    }
    if (toolName === 'run_commands') {
        const batch = await executeRunCommands(args);
        return batch.results;
    }
    if (toolName === 'set_image_fill' || toolName === 'create_image_node' || toolName === 'upload_image') {
        const hydrated = await hydrateImageSource(args);
        return await callFigma(toolName, hydrated);
    }
    if (toolName === 'export_image') {
        if (Array.isArray(args?.nodeIds)) {
            const { saveDir, ...figmaArgs } = args;
            const result = await callFigma('export_image', figmaArgs);
            const items = result?.items || [];
            if (saveDir) {
                const resolvedDir = path.resolve(String(saveDir));
                fs.mkdirSync(resolvedDir, { recursive: true });
                const used = new Set();
                const files = items.map((item) => {
                    let fname = item.filename || `${item.nodeId.replace(/:/g, '_')}.png`;
                    if (used.has(fname)) {
                        const ext = path.extname(fname);
                        const base = path.basename(fname, ext);
                        fname = `${base}_${item.nodeId.replace(/:/g, '_')}${ext}`;
                    }
                    used.add(fname);
                    const outPath = path.join(resolvedDir, fname);
                    const written = writeExportFile(outPath, item.base64, item.mimeType, fname);
                    return { nodeId: item.nodeId, ...written };
                });
                return {
                    saveDir: resolvedDir,
                    paths: files.map((f) => f.savePath),
                    files,
                };
            }
            return result;
        }
        if (args?.savePath) {
            const { savePath, ...figmaArgs } = args;
            const result = await callFigma('export_image', figmaArgs);
            if (!result?.base64) {
                throw new Error('export_image did not return base64 data');
            }
            return writeExportFile(savePath, result.base64, result.mimeType, result.filename);
        }
    }
    if (toolName === 'export_page_overview' && args?.savePath) {
        const { savePath, ...figmaArgs } = args;
        const result = await callFigma('export_page_overview', figmaArgs);
        if (!result?.base64) {
            throw new Error('export_page_overview did not return base64 data');
        }
        return writeExportFile(savePath, result.base64, result.mimeType, result.filename);
    }
    return await callFigma(toolName, args);
}
const TOOLS = [
    {
        name: 'list_pages',
        description: 'List all pages and top-level frames in the document.',
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'create_page',
        description: 'Create a new page in the Figma document.',
        inputSchema: {
            type: 'object',
            properties: { name: { type: 'string', description: 'Page name' } },
            required: ['name'],
        },
    },
    {
        name: 'set_current_page',
        description: 'Switch the active page by pageId or name.',
        inputSchema: {
            type: 'object',
            properties: { pageId: { type: 'string' }, name: { type: 'string' } },
        },
    },
    {
        name: 'rename_page',
        description: 'Rename a page by pageId.',
        inputSchema: {
            type: 'object',
            properties: { pageId: { type: 'string' }, name: { type: 'string' } },
            required: ['pageId', 'name'],
        },
    },
    {
        name: 'delete_page',
        description: 'Delete a page by pageId (switches away first if it is the current page).',
        inputSchema: {
            type: 'object',
            properties: { pageId: { type: 'string' } },
            required: ['pageId'],
        },
    },
    {
        name: 'reorder_pages',
        description: 'Move a page to a specific index in the document.',
        inputSchema: {
            type: 'object',
            properties: { pageId: { type: 'string' }, index: { type: 'number' } },
            required: ['pageId', 'index'],
        },
    },
    {
        name: 'set_page_background',
        description: 'Set the canvas background color of a page.',
        inputSchema: {
            type: 'object',
            properties: { pageId: { type: 'string' }, color: {} },
            required: ['color'],
        },
    },
    {
        name: 'get_node',
        description: 'Get deep sanitized structure of a node by ID or name (includes boundVariables and styleIds).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                nodeName: { type: 'string' },
                depth: { type: 'number', description: 'Max depth (default 6)' },
            },
        },
    },
    {
        name: 'get_design_context',
        description: 'Read the layout, styles, and text of a node or selection.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' }, nodeName: { type: 'string' } },
        },
    },
    {
        name: 'get_variable_defs',
        description: 'Read design tokens (variables, local paint/text styles).',
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'list_variables',
        description: 'List variable collections, modes, and variables with values per mode, scopes, and codeSyntax.',
        inputSchema: {
            type: 'object',
            properties: { collectionId: { type: 'string' } },
        },
    },
    {
        name: 'list_styles',
        description: 'List local PAINT, TEXT, EFFECT, and GRID styles.',
        inputSchema: {
            type: 'object',
            properties: { type: { type: 'string', enum: ['PAINT', 'TEXT', 'EFFECT', 'GRID'] } },
        },
    },
    {
        name: 'list_components',
        description: 'List components and component sets with variant props and property definitions.',
        inputSchema: {
            type: 'object',
            properties: { pageId: { type: 'string' } },
        },
    },
    {
        name: 'list_available_fonts',
        description: 'List available Figma fonts (family + styles), optionally filtered by substring.',
        inputSchema: {
            type: 'object',
            properties: { query: { type: 'string' } },
        },
    },
    {
        name: 'check_fonts',
        description: 'Check which {family, style} fonts load cleanly in Figma.',
        inputSchema: {
            type: 'object',
            properties: { fonts: { type: 'array', items: { type: 'object' } } },
            required: ['fonts'],
        },
    },
    {
        name: 'create_nodes',
        description: 'Draw new UI elements (FRAME, COMPONENT, RECTANGLE, ELLIPSE, LINE, VECTOR, TEXT) from a JSON tree. Supports layoutGrow, layoutAlign, strokesIncludedInLayout, itemReverseZIndex, paragraphIndent, paragraphSpacing, scrollBehavior, overflowDirection, layoutGrids, isMask, etc.',
        inputSchema: {
            type: 'object',
            properties: {
                parentId: { type: 'string' },
                pageId: { type: 'string' },
                node: { type: 'object' },
            },
            required: ['node'],
        },
    },
    {
        name: 'generate_figma_design',
        description: 'Alias for create_nodes.',
        inputSchema: {
            type: 'object',
            properties: {
                parentId: { type: 'string' },
                pageId: { type: 'string' },
                node: { type: 'object' },
            },
            required: ['node'],
        },
    },
    {
        name: 'update_nodes',
        description: 'Patch properties of existing nodes (layoutGrow, layoutAlign, strokesIncludedInLayout, itemReverseZIndex, paragraphIndent, paragraphSpacing, scrollBehavior, etc.).',
        inputSchema: {
            type: 'object',
            properties: { patches: { type: 'array', items: { type: 'object' } } },
            required: ['patches'],
        },
    },
    {
        name: 'set_text_ranges',
        description: 'Apply per-range styles (fontName, fontSize, fills, textDecoration, hyperlink, letterSpacing, lineHeight, listOptions, paragraphIndent, paragraphSpacing) on a TEXT node.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                ranges: { type: 'array', items: { type: 'object' } },
            },
            required: ['nodeId', 'ranges'],
        },
    },
    {
        name: 'delete_nodes',
        description: 'Delete nodes by ID.',
        inputSchema: {
            type: 'object',
            properties: { ids: { type: 'array', items: { type: 'string' } } },
            required: ['ids'],
        },
    },
    {
        name: 'duplicate_nodes',
        description: 'Duplicate nodes by ID.',
        inputSchema: {
            type: 'object',
            properties: { ids: { type: 'array', items: { type: 'string' } } },
            required: ['ids'],
        },
    },
    {
        name: 'reorder_nodes',
        description: 'Reorder a node in its parent (bringToFront, sendToBack, bringForward, sendBackward).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                action: { type: 'string', enum: ['bringToFront', 'sendToBack', 'bringForward', 'sendBackward'] },
            },
            required: ['nodeId', 'action'],
        },
    },
    {
        name: 'move_nodes',
        description: 'Move nodes into another parent container (frame, section, group, or page), optionally at index.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                parentId: { type: 'string' },
                index: { type: 'number' },
            },
            required: ['nodeIds', 'parentId'],
        },
    },
    {
        name: 'reparent',
        description: 'Alias for move_nodes.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                parentId: { type: 'string' },
                index: { type: 'number' },
            },
            required: ['nodeIds', 'parentId'],
        },
    },
    {
        name: 'group_nodes',
        description: 'Group nodes into a Figma GroupNode.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                name: { type: 'string' },
            },
            required: ['nodeIds'],
        },
    },
    {
        name: 'ungroup_nodes',
        description: 'Ungroup one or more GroupNodes.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                groupId: { type: 'string' },
            },
        },
    },
    {
        name: 'create_section',
        description: 'Create a Figma Section on a page.',
        inputSchema: {
            type: 'object',
            properties: {
                pageId: { type: 'string' },
                name: { type: 'string' },
                x: { type: 'number' },
                y: { type: 'number' },
                width: { type: 'number' },
                height: { type: 'number' },
                fill: {},
                fills: {},
            },
        },
    },
    {
        name: 'boolean_operation',
        description: 'Perform a boolean operation (UNION, SUBTRACT, INTERSECT, EXCLUDE) on nodes.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                op: { type: 'string', enum: ['UNION', 'SUBTRACT', 'INTERSECT', 'EXCLUDE'] },
                name: { type: 'string' },
            },
            required: ['nodeIds', 'op'],
        },
    },
    {
        name: 'flatten_nodes',
        description: 'Flatten nodes into a single VectorNode.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                name: { type: 'string' },
            },
            required: ['nodeIds'],
        },
    },
    {
        name: 'clone_to',
        description: 'Clone a node into a specific parentId or pageId at (x, y).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                parentId: { type: 'string' },
                pageId: { type: 'string' },
                x: { type: 'number' },
                y: { type: 'number' },
            },
            required: ['nodeId'],
        },
    },
    {
        name: 'get_screenshot',
        description: 'Capture a PNG image of a node or selection.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' }, nodeName: { type: 'string' } },
        },
    },
    {
        name: 'run_commands',
        description: 'Run multiple tool calls sequentially. Supports $0.rootId, $prev.rootId, stopOnError, and per-command timings.',
        inputSchema: {
            type: 'object',
            properties: {
                commands: { type: 'array', items: { type: 'object' } },
                stopOnError: { type: 'boolean' },
            },
            required: ['commands'],
        },
    },
    {
        name: 'get_reactions',
        description: 'Get prototype interactions and animations from a node.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' }, nodeName: { type: 'string' } },
        },
    },
    {
        name: 'set_reactions',
        description: 'Set prototype interactions (OVERLAY, SCROLL_TO, BACK, OPEN_URL, ON_HOVER, WHILE_HOVERING, AFTER_TIMEOUT, MOUSE_ENTER/LEAVE, etc.).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                reactions: { type: 'array', items: { type: 'object' } },
            },
            required: ['nodeId', 'reactions'],
        },
    },
    {
        name: 'ensure_variants',
        description: 'Combine frames into a Component Set for Smart Animate variants.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                propertyName: { type: 'string' },
                variantNames: { type: 'array', items: { type: 'string' } },
            },
            required: ['nodeIds'],
        },
    },
    {
        name: 'create_component_set',
        description: 'Combine components into a Component Set.',
        inputSchema: {
            type: 'object',
            properties: {
                componentIds: { type: 'array', items: { type: 'string' } },
                name: { type: 'string' },
            },
            required: ['componentIds'],
        },
    },
    {
        name: 'combine_as_variants',
        description: 'Alias for create_component_set.',
        inputSchema: {
            type: 'object',
            properties: {
                componentIds: { type: 'array', items: { type: 'string' } },
                name: { type: 'string' },
            },
            required: ['componentIds'],
        },
    },
    {
        name: 'add_component_property',
        description: 'Add a component property (TEXT, BOOLEAN, INSTANCE_SWAP, VARIANT).',
        inputSchema: {
            type: 'object',
            properties: {
                componentId: { type: 'string' },
                name: { type: 'string' },
                type: { type: 'string', enum: ['TEXT', 'BOOLEAN', 'INSTANCE_SWAP', 'VARIANT'] },
                defaultValue: {},
            },
            required: ['componentId', 'name', 'type', 'defaultValue'],
        },
    },
    {
        name: 'edit_component_property',
        description: 'Edit an existing component property.',
        inputSchema: {
            type: 'object',
            properties: {
                componentId: { type: 'string' },
                propertyName: { type: 'string' },
                name: { type: 'string' },
                defaultValue: {},
                preferredValues: { type: 'array', items: { type: 'object' } },
            },
            required: ['componentId', 'propertyName'],
        },
    },
    {
        name: 'delete_component_property',
        description: 'Delete a component property.',
        inputSchema: {
            type: 'object',
            properties: {
                componentId: { type: 'string' },
                propertyName: { type: 'string' },
            },
            required: ['componentId', 'propertyName'],
        },
    },
    {
        name: 'link_component_property',
        description: 'Bind a component property to a child node field (characters, visible, mainComponent).',
        inputSchema: {
            type: 'object',
            properties: {
                componentId: { type: 'string' },
                nodeId: { type: 'string' },
                field: { type: 'string', enum: ['characters', 'visible', 'mainComponent'] },
                propertyName: { type: 'string' },
            },
            required: ['nodeId', 'field', 'propertyName'],
        },
    },
    {
        name: 'set_component_description',
        description: 'Set description and documentationLinks on a component or component set.',
        inputSchema: {
            type: 'object',
            properties: {
                componentId: { type: 'string' },
                description: { type: 'string' },
                documentationLinks: { type: 'array', items: {} },
            },
            required: ['componentId'],
        },
    },
    {
        name: 'set_instance_properties',
        description: 'Set component properties on a component instance.',
        inputSchema: {
            type: 'object',
            properties: {
                instanceId: { type: 'string' },
                properties: { type: 'object' },
            },
            required: ['instanceId', 'properties'],
        },
    },
    {
        name: 'reset_instance_overrides',
        description: 'Reset all overrides on an instance.',
        inputSchema: {
            type: 'object',
            properties: { instanceId: { type: 'string' } },
            required: ['instanceId'],
        },
    },
    {
        name: 'get_main_component',
        description: 'Get the main component of an instance.',
        inputSchema: {
            type: 'object',
            properties: { instanceId: { type: 'string' } },
            required: ['instanceId'],
        },
    },
    {
        name: 'export_image',
        description: 'Export single node (nodeId + optional savePath) or batch nodes (nodeIds + optional saveDir) as PNG, JPG, SVG, or PDF.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                nodeName: { type: 'string' },
                nodeIds: { type: 'array', items: { type: 'string' } },
                format: { type: 'string' },
                scale: { type: 'number' },
                savePath: { type: 'string' },
                saveDir: { type: 'string' },
            },
        },
    },
    {
        name: 'export_page_overview',
        description: 'Export a single PNG overview of all top-level nodes on a page.',
        inputSchema: {
            type: 'object',
            properties: {
                pageId: { type: 'string' },
                format: { type: 'string' },
                scale: { type: 'number' },
                savePath: { type: 'string' },
            },
        },
    },
    {
        name: 'list_images',
        description: 'Scan a node or selection for image fills.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' }, nodeName: { type: 'string' } },
        },
    },
    {
        name: 'set_image_fill',
        description: 'Assign an image fill from base64, filePath, url, or imageHash with optional scaleMode, imageTransform, rotation, and filters.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                base64: { type: 'string' },
                filePath: { type: 'string' },
                url: { type: 'string' },
                imageHash: { type: 'string' },
                scaleMode: { type: 'string' },
                imageTransform: { type: 'array' },
                rotation: { type: 'number' },
                filters: { type: 'object' },
                replace: { type: 'boolean' },
            },
            required: ['nodeId'],
        },
    },
    {
        name: 'upload_image',
        description: 'Upload an image once from filePath, url, or base64 and return {imageHash, width, height} for reuse across multiple fills.',
        inputSchema: {
            type: 'object',
            properties: {
                filePath: { type: 'string' },
                url: { type: 'string' },
                base64: { type: 'string' },
            },
        },
    },
    {
        name: 'create_image_node',
        description: 'Create an image rectangle in one call from filePath, url, base64, or imageHash.',
        inputSchema: {
            type: 'object',
            properties: {
                pageId: { type: 'string' },
                parentId: { type: 'string' },
                filePath: { type: 'string' },
                url: { type: 'string' },
                base64: { type: 'string' },
                imageHash: { type: 'string' },
                name: { type: 'string' },
                width: { type: 'number' },
                height: { type: 'number' },
                x: { type: 'number' },
                y: { type: 'number' },
                scaleMode: { type: 'string' },
                imageTransform: { type: 'array' },
                rotation: { type: 'number' },
                filters: { type: 'object' },
                cornerRadius: { type: 'number' },
            },
        },
    },
    {
        name: 'create_node_from_svg',
        description: 'Create a Figma node from an SVG string.',
        inputSchema: {
            type: 'object',
            properties: {
                svg: { type: 'string' },
                parentId: { type: 'string' },
                pageId: { type: 'string' },
            },
            required: ['svg'],
        },
    },
    {
        name: 'create_instance',
        description: 'Create an instance of a ComponentNode with optional overrides.',
        inputSchema: {
            type: 'object',
            properties: {
                componentId: { type: 'string' },
                parentId: { type: 'string' },
                pageId: { type: 'string' },
                x: { type: 'number' },
                y: { type: 'number' },
                overrides: { type: 'object' },
            },
            required: ['componentId'],
        },
    },
    {
        name: 'set_prototype_start',
        description: 'Set one or more prototype flow starting points on frames.',
        inputSchema: {
            type: 'object',
            properties: {
                frameId: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                flows: { type: 'array', items: { type: 'object' } },
            },
        },
    },
    {
        name: 'set_flow_starting_point',
        description: 'Alias for set_prototype_start (supports multiple flows with descriptions).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                frameId: { type: 'string' },
                name: { type: 'string' },
                description: { type: 'string' },
                flows: { type: 'array', items: { type: 'object' } },
            },
        },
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
                limit: { type: 'number' },
            },
        },
    },
    {
        name: 'select_nodes',
        description: 'Select nodes in Figma and zoom to them.',
        inputSchema: {
            type: 'object',
            properties: { nodeIds: { type: 'array', items: { type: 'string' } } },
            required: ['nodeIds'],
        },
    },
    {
        name: 'zoom_to_nodes',
        description: 'Alias for select_nodes.',
        inputSchema: {
            type: 'object',
            properties: { nodeIds: { type: 'array', items: { type: 'string' } } },
            required: ['nodeIds'],
        },
    },
    {
        name: 'create_variable_collection',
        description: 'Create a Figma variable collection.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string' },
                modes: { type: 'array', items: { type: 'string' } },
            },
            required: ['name'],
        },
    },
    {
        name: 'delete_variable_collection',
        description: 'Delete a variable collection by ID.',
        inputSchema: {
            type: 'object',
            properties: { collectionId: { type: 'string' } },
            required: ['collectionId'],
        },
    },
    {
        name: 'add_variable_mode',
        description: 'Add a mode to an existing variable collection.',
        inputSchema: {
            type: 'object',
            properties: { collectionId: { type: 'string' }, name: { type: 'string' } },
            required: ['collectionId', 'name'],
        },
    },
    {
        name: 'rename_variable_mode',
        description: 'Rename a mode in a variable collection.',
        inputSchema: {
            type: 'object',
            properties: {
                collectionId: { type: 'string' },
                modeId: { type: 'string' },
                oldName: { type: 'string' },
                name: { type: 'string' },
            },
            required: ['collectionId', 'name'],
        },
    },
    {
        name: 'create_variable',
        description: 'Create a Figma variable (supports hex colors and {alias: variableId} in valuesByMode).',
        inputSchema: {
            type: 'object',
            properties: {
                collectionId: { type: 'string' },
                name: { type: 'string' },
                resolvedType: { type: 'string', enum: ['COLOR', 'FLOAT', 'STRING', 'BOOLEAN'] },
                valuesByMode: { type: 'object' },
            },
            required: ['collectionId', 'name', 'resolvedType', 'valuesByMode'],
        },
    },
    {
        name: 'delete_variable',
        description: 'Delete a variable by ID.',
        inputSchema: {
            type: 'object',
            properties: { variableId: { type: 'string' } },
            required: ['variableId'],
        },
    },
    {
        name: 'rename_variable',
        description: 'Rename a variable.',
        inputSchema: {
            type: 'object',
            properties: { variableId: { type: 'string' }, name: { type: 'string' } },
            required: ['variableId', 'name'],
        },
    },
    {
        name: 'set_variable_value',
        description: 'Set a variable value (or {alias: variableId}) for a specific mode.',
        inputSchema: {
            type: 'object',
            properties: {
                variableId: { type: 'string' },
                mode: { type: 'string' },
                value: {},
            },
            required: ['variableId', 'mode', 'value'],
        },
    },
    {
        name: 'set_explicit_mode',
        description: 'Set an explicit variable mode on a frame/node for a collection (e.g. Dark mode preview).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                collectionId: { type: 'string' },
                mode: { type: 'string' },
            },
            required: ['nodeId', 'collectionId', 'mode'],
        },
    },
    {
        name: 'set_variable_scopes',
        description: 'Set allowed scopes on a variable.',
        inputSchema: {
            type: 'object',
            properties: {
                variableId: { type: 'string' },
                scopes: { type: 'array', items: { type: 'string' } },
            },
            required: ['variableId', 'scopes'],
        },
    },
    {
        name: 'set_variable_code_syntax',
        description: 'Set code syntax on a variable for WEB, ANDROID, or iOS.',
        inputSchema: {
            type: 'object',
            properties: {
                variableId: { type: 'string' },
                platform: { type: 'string', enum: ['WEB', 'ANDROID', 'iOS'] },
                value: { type: 'string' },
            },
            required: ['variableId', 'platform', 'value'],
        },
    },
    {
        name: 'bind_variable',
        description: 'Bind a variable to a node field (fills, strokes, opacity, strokeWeight, itemSpacing, gap, padding*, cornerRadius, width, height, fontSize, lineHeight, letterSpacing, etc.).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                field: { type: 'string' },
                variableId: { type: 'string' },
            },
            required: ['nodeId', 'field', 'variableId'],
        },
    },
    {
        name: 'create_paint_style',
        description: 'Create a local PAINT style (solid or gradient).',
        inputSchema: {
            type: 'object',
            properties: { name: { type: 'string' }, paints: {} },
            required: ['name', 'paints'],
        },
    },
    {
        name: 'create_grid_style',
        description: 'Create a local GRID style.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string' },
                layoutGrids: { type: 'array', items: { type: 'object' } },
            },
            required: ['name', 'layoutGrids'],
        },
    },
    {
        name: 'create_text_style',
        description: 'Create a local Figma TextStyle and return its style ID.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string' },
                fontName: { type: 'object' },
                fontSize: { type: 'number' },
                lineHeight: {},
                letterSpacing: {},
            },
            required: ['name'],
        },
    },
    {
        name: 'update_text_style',
        description: 'Update an existing local TEXT style.',
        inputSchema: {
            type: 'object',
            properties: {
                styleId: { type: 'string' },
                name: { type: 'string' },
                fontName: { type: 'object' },
                fontSize: { type: 'number' },
                lineHeight: {},
                letterSpacing: {},
            },
            required: ['styleId'],
        },
    },
    {
        name: 'create_effect_style',
        description: 'Create a local Figma EffectStyle and return its style ID.',
        inputSchema: {
            type: 'object',
            properties: {
                name: { type: 'string' },
                effects: { type: 'array', items: { type: 'object' } },
            },
            required: ['name', 'effects'],
        },
    },
    {
        name: 'update_effect_style',
        description: 'Update an existing local EFFECT style.',
        inputSchema: {
            type: 'object',
            properties: {
                styleId: { type: 'string' },
                name: { type: 'string' },
                effects: { type: 'array', items: { type: 'object' } },
            },
            required: ['styleId'],
        },
    },
    {
        name: 'rename_style',
        description: 'Rename any local style (paint, text, effect, grid).',
        inputSchema: {
            type: 'object',
            properties: { styleId: { type: 'string' }, name: { type: 'string' } },
            required: ['styleId', 'name'],
        },
    },
    {
        name: 'delete_style',
        description: 'Delete any local style (paint, text, effect, grid).',
        inputSchema: {
            type: 'object',
            properties: { styleId: { type: 'string' } },
            required: ['styleId'],
        },
    },
    {
        name: 'create_component',
        description: 'Create a component from a node.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' } },
        },
    },
    {
        name: 'swap_instance',
        description: 'Swap an instance to a different component.',
        inputSchema: {
            type: 'object',
            properties: { instanceId: { type: 'string' }, componentId: { type: 'string' } },
            required: ['instanceId', 'componentId'],
        },
    },
    {
        name: 'detach_instance',
        description: 'Detach a component instance into a standard frame.',
        inputSchema: {
            type: 'object',
            properties: { instanceId: { type: 'string' } },
            required: ['instanceId'],
        },
    },
    {
        name: 'set_auto_layout',
        description: 'Set or update auto-layout properties on a node.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                layoutMode: { type: 'string', enum: ['HORIZONTAL', 'VERTICAL', 'NONE'] },
                layoutWrap: { type: 'string', enum: ['WRAP', 'NO_WRAP'] },
                itemSpacing: { type: 'number' },
                counterAxisSpacing: { type: 'number' },
                padding: {},
                primaryAxisAlignItems: { type: 'string' },
                counterAxisAlignItems: { type: 'string' },
                layoutSizingHorizontal: { type: 'string' },
                layoutSizingVertical: { type: 'string' },
            },
            required: ['nodeId', 'layoutMode'],
        },
    },
    {
        name: 'wrap_in_auto_layout',
        description: 'Wrap nodes in a new auto-layout frame.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeIds: { type: 'array', items: { type: 'string' } },
                layoutMode: { type: 'string', enum: ['HORIZONTAL', 'VERTICAL'] },
            },
            required: ['nodeIds'],
        },
    },
    {
        name: 'add_annotation',
        description: 'Add a Dev Mode annotation to a node.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                label: { type: 'string' },
                labelMarkdown: { type: 'string' },
                properties: { type: 'array', items: {} },
                categoryId: { type: 'string' },
            },
            required: ['nodeId'],
        },
    },
    {
        name: 'set_dev_status',
        description: 'Set Dev Mode status (READY_FOR_DEV or COMPLETED) on a node.',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                status: { type: 'string', enum: ['READY_FOR_DEV', 'COMPLETED', 'NONE'] },
                description: { type: 'string' },
            },
            required: ['nodeId', 'status'],
        },
    },
    {
        name: 'set_plugin_data',
        description: 'Store custom key-value pluginData on a node (e.g. CMS field names).',
        inputSchema: {
            type: 'object',
            properties: {
                nodeId: { type: 'string' },
                key: { type: 'string' },
                value: { type: 'string' },
            },
            required: ['nodeId', 'key', 'value'],
        },
    },
    {
        name: 'get_plugin_data',
        description: 'Read custom pluginData key(s) from a node.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' }, key: { type: 'string' } },
            required: ['nodeId'],
        },
    },
    {
        name: 'export_css',
        description: 'Get Figma generated CSS (node.getCSSAsync) for a node.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' }, nodeName: { type: 'string' } },
        },
    },
    {
        name: 'lint',
        description: 'Audit a page or node subtree for missing text styles, unbound fills, off-8pt spacing/padding, missing auto-layout, hidden/empty nodes, missing fonts, and text overflow.',
        inputSchema: {
            type: 'object',
            properties: { pageId: { type: 'string' }, nodeId: { type: 'string' } },
        },
    },
    {
        name: 'contrast_check',
        description: 'Compute WCAG contrast ratios for each visible text node against the background fill behind it.',
        inputSchema: {
            type: 'object',
            properties: { nodeId: { type: 'string' }, pageId: { type: 'string' } },
        },
    },
    {
        name: 'help',
        description: 'List all available bridge tools and schemas (optional query or tool name filter).',
        inputSchema: {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Optional substring filter on tool name or description' },
                tool: { type: 'string', description: 'Optional exact tool name to inspect' },
            },
        },
    },
    {
        name: 'list_tools',
        description: 'Alias for help. List available bridge tools and schemas.',
        inputSchema: {
            type: 'object',
            properties: {
                query: { type: 'string' },
                tool: { type: 'string' },
            },
        },
    },
];
app.get('/tools', (req, res) => {
    const toolFilter = req.query?.tool ? String(req.query.tool).toLowerCase() : null;
    const queryFilter = req.query?.query ? String(req.query.query).toLowerCase() : null;
    let list = TOOLS;
    if (toolFilter) {
        list = TOOLS.filter((t) => t.name.toLowerCase() === toolFilter);
    }
    else if (queryFilter) {
        list = TOOLS.filter((t) => t.name.toLowerCase().includes(queryFilter) ||
            t.description.toLowerCase().includes(queryFilter));
    }
    res.json({
        ok: true,
        toolCount: TOOLS.length,
        matchedCount: list.length,
        tools: list,
    });
});
app.get('/health', async (_req, res) => {
    const connected = !!(figmaWs && figmaWs.readyState === WebSocket.OPEN);
    if (connected && inFlightCount === 0) {
        try {
            const info = await callFigma('get_plugin_info', {}, 1500);
            pluginMeta = {
                pluginVersion: info?.pluginVersion ?? pluginMeta.pluginVersion,
                pluginBuildTime: info?.pluginBuildTime ?? pluginMeta.pluginBuildTime,
                fileName: info?.fileName ?? pluginMeta.fileName,
                currentPage: info?.currentPage ?? pluginMeta.currentPage,
            };
        }
        catch (_e) {
            // Fall back to cached metadata
        }
    }
    let diskCodeJsBuildTime = null;
    try {
        diskCodeJsBuildTime = fs.statSync(CODE_JS_PATH).mtime.toISOString();
    }
    catch (_e) {
        // Ignore if code.js missing
    }
    const stalePlugin = Boolean(pluginMeta.pluginBuildTime &&
        diskCodeJsBuildTime &&
        Math.abs(Date.parse(diskCodeJsBuildTime) - Date.parse(pluginMeta.pluginBuildTime)) > 5000);
    res.json({
        ok: true,
        port: 3030,
        figmaConnected: connected,
        pluginVersion: pluginMeta.pluginVersion,
        pluginBuildTime: pluginMeta.pluginBuildTime,
        buildTime: pluginMeta.pluginBuildTime || diskCodeJsBuildTime,
        diskCodeJsBuildTime,
        stalePlugin,
        toolCount: TOOLS.length,
        fileName: pluginMeta.fileName,
        currentPage: pluginMeta.currentPage,
    });
});
app.post('/call', async (req, res) => {
    const toolName = req.body?.toolName ?? req.body?.name;
    const args = req.body?.args ?? {};
    if (!toolName) {
        res.status(400).json({ ok: false, error: 'toolName required' });
        return;
    }
    try {
        if (toolName === 'run_commands') {
            const batch = await executeRunCommands(args);
            res.json({
                ok: true,
                result: batch.results,
                timings: batch.timings,
                totalDurationMs: batch.totalDurationMs,
            });
            return;
        }
        const result = await executeTool(toolName, args);
        res.json({ ok: true, result });
    }
    catch (error) {
        const status = error?.statusCode ||
            (String(error?.message || '').startsWith('Not found:')
                ? 404
                : error?.message === 'Timeout'
                    ? 504
                    : 500);
        const body = { ok: false, error: error.message || String(error) };
        if (error?.results)
            body.results = error.results;
        res.status(status).json(body);
    }
});
const mcpServer = new Server({ name: 'figma-mcp-alternative', version: '2.0.0' }, { capabilities: { tools: {} } });
mcpServer.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: TOOLS,
}));
mcpServer.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        if (name === 'run_commands') {
            const batch = await executeRunCommands(args || {});
            return {
                content: [
                    {
                        type: 'text',
                        text: JSON.stringify({ results: batch.results, timings: batch.timings, totalDurationMs: batch.totalDurationMs }, null, 2),
                    },
                ],
            };
        }
        const result = await executeTool(name, args || {});
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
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
