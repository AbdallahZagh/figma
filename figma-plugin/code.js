"use strict";
/// <reference types="@figma/plugin-typings" />
const PLUGIN_VERSION = '2.0.0';
const PLUGIN_BUILD_TIME = '2026-11-17T09:02:45.336Z';
class NotFoundError extends Error {
    statusCode = 404;
    results;
    constructor(message, results) {
        super(message);
        this.name = 'NotFoundError';
        if (results)
            this.results = results;
    }
}
function wrapPlanLimitError(err) {
    const msg = err?.message || String(err);
    if (/limited to \d+ (page|mode)|starter|upgrade.*plan|dev mode|not available on.*plan|permission/i.test(msg)) {
        return new Error(`Figma Starter plan limit: ${msg} (This is a Figma plan restriction, not a plugin error.)`);
    }
    return err instanceof Error ? err : new Error(msg);
}
figma.showUI(__html__, { width: 320, height: 240 });
function sendPluginState(type = 'plugin_state') {
    try {
        const page = figma.currentPage && !figma.currentPage.removed ? figma.currentPage : figma.root.children.find(p => !p.removed);
        figma.ui.postMessage({
            type,
            pluginVersion: PLUGIN_VERSION,
            pluginBuildTime: PLUGIN_BUILD_TIME,
            fileName: figma.root.name,
            currentPage: page ? page.name : '',
        });
    }
    catch (_e) {
        // Ignore transient page state during deletion
    }
}
sendPluginState('plugin_hello');
figma.on('currentpagechange', () => {
    sendPluginState('plugin_state');
});
async function dispatchTool(toolName, args) {
    const actualTool = toolName === 'generate_figma_design' ? 'create_nodes' : toolName;
    switch (actualTool) {
        case 'get_plugin_info':
            return {
                pluginVersion: PLUGIN_VERSION,
                pluginBuildTime: PLUGIN_BUILD_TIME,
                fileName: figma.root.name,
                currentPage: figma.currentPage.name,
            };
        case 'list_pages':
            return handleListPages();
        case 'create_page':
            return handleCreatePage(args);
        case 'set_current_page':
            return handleSetCurrentPage(args);
        case 'rename_page':
            return handleRenamePage(args);
        case 'delete_page':
            return handleDeletePage(args);
        case 'reorder_pages':
            return handleReorderPages(args);
        case 'set_page_background':
            return handleSetPageBackground(args);
        case 'get_node':
        case 'get_design_context':
            return handleGetNode(args);
        case 'get_variable_defs':
            return handleGetVariableDefs();
        case 'get_screenshot':
            return handleGetScreenshot(args);
        case 'create_nodes':
            return handleCreateNodes(args);
        case 'update_nodes':
            return handleUpdateNodes(args);
        case 'delete_nodes':
            return handleDeleteNodes(args);
        case 'duplicate_nodes':
            return handleDuplicateNodes(args);
        case 'reorder_nodes':
            return handleReorderNodes(args);
        case 'move_nodes':
        case 'reparent':
            return handleMoveNodes(args);
        case 'group_nodes':
            return handleGroupNodes(args);
        case 'ungroup_nodes':
            return handleUngroupNodes(args);
        case 'create_section':
            return handleCreateSection(args);
        case 'boolean_operation':
            return handleBooleanOperation(args);
        case 'flatten_nodes':
            return handleFlattenNodes(args);
        case 'clone_to':
            return handleCloneTo(args);
        case 'get_reactions':
            return handleGetReactions(args);
        case 'set_reactions':
            return handleSetReactions(args);
        case 'ensure_variants':
            return handleEnsureVariants(args);
        case 'create_component_set':
        case 'combine_as_variants':
            return handleCreateComponentSet(args);
        case 'add_component_property':
            return handleAddComponentProperty(args);
        case 'edit_component_property':
            return handleEditComponentProperty(args);
        case 'delete_component_property':
            return handleDeleteComponentProperty(args);
        case 'link_component_property':
            return handleLinkComponentProperty(args);
        case 'set_component_description':
            return handleSetComponentDescription(args);
        case 'set_instance_properties':
            return handleSetInstanceProperties(args);
        case 'reset_instance_overrides':
            return handleResetInstanceOverrides(args);
        case 'get_main_component':
            return handleGetMainComponent(args);
        case 'export_image':
            return handleExportImage(args);
        case 'export_page_overview':
            return handleExportPageOverview(args);
        case 'list_images':
            return handleListImages(args);
        case 'set_image_fill':
            return handleSetImageFill(args);
        case 'upload_image':
            return handleUploadImage(args);
        case 'create_image_node':
            return handleCreateImageNode(args);
        case 'create_node_from_svg':
            return handleCreateNodeFromSvg(args);
        case 'create_instance':
            return handleCreateInstance(args);
        case 'set_prototype_start':
        case 'set_flow_starting_point':
            return handleSetPrototypeStart(args);
        case 'find_nodes':
            return handleFindNodes(args);
        case 'select_nodes':
        case 'zoom_to_nodes':
            return handleSelectNodes(args);
        case 'list_available_fonts':
            return handleListAvailableFonts(args);
        case 'check_fonts':
            return handleCheckFonts(args);
        case 'set_text_ranges':
            return handleSetTextRanges(args);
        case 'list_variables':
            return handleListVariables(args);
        case 'list_styles':
            return handleListStyles(args);
        case 'list_components':
            return handleListComponents(args);
        case 'create_variable_collection':
            return handleCreateVariableCollection(args);
        case 'delete_variable_collection':
            return handleDeleteVariableCollection(args);
        case 'add_variable_mode':
            return handleAddVariableMode(args);
        case 'rename_variable_mode':
            return handleRenameVariableMode(args);
        case 'create_variable':
            return handleCreateVariable(args);
        case 'delete_variable':
            return handleDeleteVariable(args);
        case 'rename_variable':
            return handleRenameVariable(args);
        case 'set_variable_value':
            return handleSetVariableValue(args);
        case 'set_explicit_mode':
            return handleSetExplicitMode(args);
        case 'set_variable_scopes':
            return handleSetVariableScopes(args);
        case 'set_variable_code_syntax':
            return handleSetVariableCodeSyntax(args);
        case 'bind_variable':
            return handleBindVariable(args);
        case 'create_paint_style':
            return handleCreatePaintStyle(args);
        case 'create_grid_style':
            return handleCreateGridStyle(args);
        case 'create_text_style':
            return handleCreateTextStyle(args);
        case 'update_text_style':
            return handleUpdateTextStyle(args);
        case 'create_effect_style':
            return handleCreateEffectStyle(args);
        case 'update_effect_style':
            return handleUpdateEffectStyle(args);
        case 'rename_style':
            return handleRenameStyle(args);
        case 'delete_style':
            return handleDeleteStyle(args);
        case 'create_component':
            return handleCreateComponent(args);
        case 'swap_instance':
            return handleSwapInstance(args);
        case 'detach_instance':
            return handleDetachInstance(args);
        case 'set_auto_layout':
            return handleSetAutoLayout(args);
        case 'wrap_in_auto_layout':
            return handleWrapInAutoLayout(args);
        case 'add_annotation':
            return handleAddAnnotation(args);
        case 'set_dev_status':
            return handleSetDevStatus(args);
        case 'set_plugin_data':
            return handleSetPluginData(args);
        case 'get_plugin_data':
            return handleGetPluginData(args);
        case 'export_css':
            return handleExportCss(args);
        case 'lint':
            return handleLint(args);
        case 'contrast_check':
            return handleContrastCheck(args);
        case 'run_commands':
            return handleRunCommands(args);
        default:
            throw new Error(`Tool ${toolName} not implemented in plugin.`);
    }
}
figma.ui.onmessage = async (msg) => {
    if (msg.type === 'request_plugin_hello') {
        sendPluginState('plugin_hello');
        return;
    }
    if (msg.type === 'execute_mcp_tool') {
        const { messageId, toolName, args } = msg.data;
        try {
            const result = await dispatchTool(toolName, args || {});
            figma.ui.postMessage({ type: 'mcp_tool_result', messageId, payload: { messageId, result } });
        }
        catch (error) {
            const payload = { messageId, error: error.message || String(error) };
            if (error instanceof NotFoundError || error?.statusCode === 404) {
                payload.statusCode = 404;
            }
            if (error?.results) {
                payload.results = error.results;
            }
            figma.ui.postMessage({ type: 'mcp_tool_result', messageId, payload });
        }
    }
};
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
        return value.map(item => resolveCommandRefs(item, results));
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
async function handleRunCommands(args) {
    const { commands, stopOnError = true } = args;
    if (!Array.isArray(commands))
        throw new Error('commands must be an array');
    const results = [];
    for (const cmd of commands) {
        const rawTool = cmd.tool || cmd.toolName;
        const actualTool = rawTool === 'generate_figma_design' ? 'create_nodes' : rawTool;
        if (actualTool === 'run_commands') {
            throw new Error('Nested run_commands is not supported');
        }
        const resolvedArgs = resolveCommandRefs(cmd.args || {}, results);
        try {
            const res = await dispatchTool(actualTool, resolvedArgs);
            results.push(res);
        }
        catch (e) {
            if (stopOnError)
                throw e;
            results.push({ ok: false, error: e.message || String(e) });
        }
    }
    return { results };
}
// --- CORE UTILITIES ---
function safeMixed(val) {
    if (val === figma.mixed)
        return 'mixed';
    if (Array.isArray(val))
        return val.map(safeMixed);
    if (val !== null && typeof val === 'object') {
        const out = {};
        for (const k in val) {
            out[k] = safeMixed(val[k]);
        }
        return out;
    }
    return val;
}
function parseColor(val) {
    if (typeof val === 'string') {
        let hex = val.trim().replace(/^#/, '');
        if (hex.length === 3)
            hex = hex.split('').map(c => c + c).join('');
        if (hex.length === 4)
            hex = hex.split('').map(c => c + c).join('');
        if (hex.length === 6 || hex.length === 8) {
            const r = parseInt(hex.slice(0, 2), 16) / 255;
            const g = parseInt(hex.slice(2, 4), 16) / 255;
            const b = parseInt(hex.slice(4, 6), 16) / 255;
            if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b))
                return null;
            if (hex.length === 8) {
                const a = parseInt(hex.slice(6, 8), 16) / 255;
                if (Number.isNaN(a))
                    return null;
                return { r, g, b, a };
            }
            return { r, g, b };
        }
        return null;
    }
    if (val && typeof val === 'object' && 'r' in val && 'g' in val && 'b' in val) {
        return val;
    }
    return null;
}
function toRGBA(val, fallbackAlpha = 1) {
    const c = parseColor(val);
    if (!c)
        return null;
    return { r: c.r, g: c.g, b: c.b, a: 'a' in c ? c.a : fallbackAlpha };
}
function createSolidPaint(colorVal, extra) {
    const c = parseColor(colorVal);
    if (!c)
        return null;
    const paint = {
        type: 'SOLID',
        color: { r: c.r, g: c.g, b: c.b },
    };
    const opacity = extra?.opacity !== undefined ? extra.opacity : ('a' in c ? c.a : undefined);
    if (opacity !== undefined)
        paint.opacity = opacity;
    if (extra?.visible !== undefined)
        paint.visible = extra.visible;
    if (extra?.blendMode !== undefined)
        paint.blendMode = extra.blendMode;
    return paint;
}
function angleToGradientTransform(angleDeg = 0) {
    const rad = (angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return [
        [cos, sin, 0.5 - 0.5 * cos - 0.5 * sin],
        [-sin, cos, 0.5 + 0.5 * sin - 0.5 * cos],
    ];
}
function parseSinglePaint(item, warnings) {
    if (typeof item === 'string') {
        if (item.trim().toLowerCase() === 'none')
            return null;
        const p = createSolidPaint(item);
        if (!p && warnings)
            warnings.push(`Invalid color string: ${item}`);
        return p;
    }
    if (!item || typeof item !== 'object') {
        if (warnings)
            warnings.push(`Invalid paint item: ${JSON.stringify(item)}`);
        return null;
    }
    if (!item.type && 'r' in item && 'g' in item && 'b' in item) {
        return createSolidPaint(item);
    }
    const inferredType = item.type ||
        (item.stops || item.gradientStops ? 'GRADIENT_LINEAR' : item.imageHash ? 'IMAGE' : 'SOLID');
    if (inferredType === 'SOLID') {
        const p = createSolidPaint(item.color ?? item, {
            opacity: item.opacity,
            visible: item.visible,
            blendMode: item.blendMode,
        });
        if (!p && warnings)
            warnings.push(`Invalid SOLID paint: ${JSON.stringify(item)}`);
        return p;
    }
    if (inferredType === 'GRADIENT_LINEAR' ||
        inferredType === 'GRADIENT_RADIAL' ||
        inferredType === 'GRADIENT_ANGULAR' ||
        inferredType === 'GRADIENT_DIAMOND') {
        const rawStops = item.stops || item.gradientStops;
        if (!Array.isArray(rawStops) || rawStops.length < 2) {
            if (warnings)
                warnings.push(`Gradient paint requires at least 2 stops: ${JSON.stringify(item)}`);
            return null;
        }
        const gradientStops = [];
        for (const s of rawStops) {
            const rgba = toRGBA(s.color, 1);
            if (!rgba) {
                if (warnings)
                    warnings.push(`Invalid gradient stop color: ${JSON.stringify(s)}`);
                return null;
            }
            gradientStops.push({ position: Number(s.position ?? 0), color: rgba });
        }
        const gradientTransform = Array.isArray(item.gradientTransform)
            ? item.gradientTransform
            : angleToGradientTransform(Number(item.angle ?? 0));
        const paint = {
            type: inferredType,
            gradientStops,
            gradientTransform,
        };
        if (item.visible !== undefined)
            paint.visible = Boolean(item.visible);
        if (item.opacity !== undefined)
            paint.opacity = Number(item.opacity);
        if (item.blendMode !== undefined)
            paint.blendMode = item.blendMode;
        return paint;
    }
    if (inferredType === 'IMAGE') {
        if (!item.imageHash) {
            if (warnings)
                warnings.push(`IMAGE paint missing imageHash: ${JSON.stringify(item)}`);
            return null;
        }
        const paint = {
            type: 'IMAGE',
            imageHash: String(item.imageHash),
            scaleMode: item.scaleMode || 'FILL',
        };
        if (item.visible !== undefined)
            paint.visible = Boolean(item.visible);
        if (item.opacity !== undefined)
            paint.opacity = Number(item.opacity);
        if (item.blendMode !== undefined)
            paint.blendMode = item.blendMode;
        if (item.scalingFactor !== undefined)
            paint.scalingFactor = Number(item.scalingFactor);
        if (item.rotation !== undefined)
            paint.rotation = Number(item.rotation);
        if (item.imageTransform !== undefined)
            paint.imageTransform = item.imageTransform;
        if (item.filters !== undefined)
            paint.filters = item.filters;
        return paint;
    }
    if (warnings)
        warnings.push(`Unsupported paint type: ${inferredType}`);
    return null;
}
function parsePaints(val, warnings) {
    if (val === null)
        return [];
    if (typeof val === 'string') {
        if (val.trim().toLowerCase() === 'none')
            return [];
        const p = createSolidPaint(val);
        if (!p) {
            if (warnings)
                warnings.push(`Invalid fill/stroke color: ${val}`);
            return null;
        }
        return [p];
    }
    if (Array.isArray(val)) {
        if (val.length === 0)
            return [];
        const out = [];
        for (const item of val) {
            const p = parseSinglePaint(item, warnings);
            if (p)
                out.push(p);
        }
        return out;
    }
    if (typeof val === 'object') {
        const p = parseSinglePaint(val, warnings);
        return p ? [p] : null;
    }
    if (warnings)
        warnings.push(`Invalid paint value: ${JSON.stringify(val)}`);
    return null;
}
function parseEffects(val, warnings) {
    if (!Array.isArray(val))
        return [];
    const out = [];
    for (const e of val) {
        if (!e || typeof e !== 'object')
            continue;
        if (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW') {
            const color = toRGBA(e.color ?? '#00000040', 0.25) || { r: 0, g: 0, b: 0, a: 0.25 };
            const effect = {
                type: e.type,
                color,
                offset: { x: Number(e.offset?.x ?? 0), y: Number(e.offset?.y ?? 4) },
                radius: Number(e.radius ?? 4),
                spread: Number(e.spread ?? 0),
                visible: e.visible !== undefined ? Boolean(e.visible) : true,
                blendMode: e.blendMode || 'NORMAL',
            };
            if (e.type === 'DROP_SHADOW' && e.showShadowBehindNode !== undefined) {
                effect.showShadowBehindNode = Boolean(e.showShadowBehindNode);
            }
            out.push(effect);
        }
        else if (e.type === 'LAYER_BLUR' || e.type === 'BACKGROUND_BLUR') {
            out.push({
                type: e.type,
                blurType: 'NORMAL',
                radius: Number(e.radius ?? 4),
                visible: e.visible !== undefined ? Boolean(e.visible) : true,
            });
        }
        else if (warnings) {
            warnings.push(`Unsupported effect type: ${e.type}`);
        }
    }
    return out;
}
function parseLayoutGrids(val, warnings) {
    if (!Array.isArray(val))
        return [];
    const out = [];
    for (const g of val) {
        if (!g || typeof g !== 'object')
            continue;
        const pattern = g.pattern || 'COLUMNS';
        const color = g.color ? toRGBA(g.color, 0.1) || { r: 1, g: 0, b: 0, a: 0.1 } : { r: 1, g: 0, b: 0, a: 0.1 };
        const visible = g.visible !== undefined ? Boolean(g.visible) : true;
        if (pattern === 'GRID') {
            out.push({
                pattern: 'GRID',
                sectionSize: Number(g.sectionSize ?? 8),
                visible,
                color,
            });
        }
        else if (pattern === 'COLUMNS' || pattern === 'ROWS') {
            const alignment = g.alignment || 'STRETCH';
            const grid = {
                pattern,
                alignment,
                gutterSize: Number(g.gutterSize ?? 16),
                count: g.count === 'AUTO' || g.count === Infinity ? Infinity : Number(g.count ?? 12),
                visible,
                color,
            };
            if (g.offset !== undefined && alignment !== 'CENTER')
                grid.offset = Number(g.offset);
            if (g.sectionSize !== undefined && alignment !== 'STRETCH')
                grid.sectionSize = Number(g.sectionSize);
            else if (alignment !== 'STRETCH' && grid.sectionSize === undefined)
                grid.sectionSize = 64;
            out.push(grid);
        }
        else if (warnings) {
            warnings.push(`Unsupported layoutGrid pattern: ${pattern}`);
        }
    }
    return out;
}
function parseLineHeight(val) {
    if (typeof val === 'number') {
        return { value: val, unit: 'PIXELS' };
    }
    if (val === 'AUTO') {
        return { unit: 'AUTO' };
    }
    if (val && typeof val === 'object') {
        if (val.unit === 'AUTO')
            return { unit: 'AUTO' };
        if (val.unit === 'PIXELS' || val.unit === 'PERCENT') {
            return { value: Number(val.value ?? 0), unit: val.unit };
        }
    }
    return null;
}
function parseLetterSpacing(val) {
    if (typeof val === 'number') {
        return { value: val, unit: 'PERCENT' };
    }
    if (val && typeof val === 'object' && (val.unit === 'PIXELS' || val.unit === 'PERCENT')) {
        return { value: Number(val.value ?? 0), unit: val.unit };
    }
    return null;
}
function parseHyperlink(val) {
    if (val === null)
        return null;
    if (typeof val === 'string')
        return { type: 'URL', value: val };
    if (val && typeof val === 'object' && val.value !== undefined) {
        return { type: val.type === 'NODE' ? 'NODE' : 'URL', value: String(val.value) };
    }
    return null;
}
function parseListOptions(val) {
    if (typeof val === 'string') {
        const upper = val.toUpperCase();
        if (upper === 'ORDERED' || upper === 'UNORDERED' || upper === 'NONE') {
            return { type: upper };
        }
    }
    if (val && typeof val === 'object' && val.type) {
        return { type: val.type };
    }
    return null;
}
async function loadFontWithFallback(family, style) {
    try {
        const font = { family, style };
        await figma.loadFontAsync(font);
        return { fontName: font };
    }
    catch (_e) {
        try {
            const fallback = { family: 'Roboto', style: 'Regular' };
            await figma.loadFontAsync(fallback);
            return { fontName: fallback, warning: `Font ${family} ${style} not found, fell back to Roboto Regular` };
        }
        catch (_e2) {
            const sysFallback = { family: 'Inter', style: 'Regular' };
            await figma.loadFontAsync(sysFallback);
            return { fontName: sysFallback, warning: `Font ${family} ${style} and Roboto not found, fell back to Inter Regular` };
        }
    }
}
async function loadExistingTextFonts(node) {
    if (node.fontName !== figma.mixed) {
        await figma.loadFontAsync(node.fontName);
        return;
    }
    if (node.characters.length > 0) {
        const fonts = node.getRangeAllFontNames(0, node.characters.length);
        for (const f of fonts) {
            await figma.loadFontAsync(f);
        }
    }
    else {
        await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
    }
}
async function applyTextProperties(node, data, warnings, isUpdate) {
    if (data.textStyleId !== undefined) {
        try {
            if (typeof node.setTextStyleIdAsync === 'function') {
                await node.setTextStyleIdAsync(String(data.textStyleId));
            }
            else {
                node.textStyleId = String(data.textStyleId);
            }
        }
        catch (e) {
            warnings.push(`Failed to apply textStyleId ${data.textStyleId}: ${e.message}`);
        }
    }
    let loadedFont = null;
    if (data.fontName !== undefined) {
        const family = data.fontName?.family || 'Inter';
        const style = data.fontName?.style || 'Regular';
        if (isUpdate) {
            try {
                await loadExistingTextFonts(node);
            }
            catch (_e) {
                // Continue to load target font even if old mixed font cannot be loaded
            }
        }
        const loaded = await loadFontWithFallback(family, style);
        if (loaded.warning)
            warnings.push(loaded.warning);
        loadedFont = loaded.fontName;
        node.fontName = loadedFont;
    }
    else if (isUpdate) {
        await loadExistingTextFonts(node);
    }
    else if (!data.textStyleId) {
        const loaded = await loadFontWithFallback('Inter', 'Regular');
        if (loaded.warning)
            warnings.push(loaded.warning);
        loadedFont = loaded.fontName;
        node.fontName = loadedFont;
    }
    else {
        await loadExistingTextFonts(node);
    }
    // Apply font/size props BEFORE characters and fills
    if (data.fontSize !== undefined) {
        try {
            node.fontSize = Number(data.fontSize);
        }
        catch (e) {
            warnings.push(`fontSize error: ${e.message}`);
        }
    }
    if (data.lineHeight !== undefined) {
        const lh = parseLineHeight(data.lineHeight);
        if (lh)
            node.lineHeight = lh;
        else
            warnings.push(`Invalid lineHeight: ${JSON.stringify(data.lineHeight)}`);
    }
    if (data.letterSpacing !== undefined) {
        const ls = parseLetterSpacing(data.letterSpacing);
        if (ls)
            node.letterSpacing = ls;
        else
            warnings.push(`Invalid letterSpacing: ${JSON.stringify(data.letterSpacing)}`);
    }
    if (data.textAlignHorizontal !== undefined) {
        node.textAlignHorizontal = data.textAlignHorizontal;
    }
    if (data.textAlignVertical !== undefined) {
        node.textAlignVertical = data.textAlignVertical;
    }
    if (data.textCase !== undefined) {
        node.textCase = data.textCase;
    }
    if (data.textDecoration !== undefined) {
        node.textDecoration = data.textDecoration;
    }
    if (data.paragraphSpacing !== undefined) {
        node.paragraphSpacing = Number(data.paragraphSpacing);
    }
    if (data.paragraphIndent !== undefined) {
        node.paragraphIndent = Number(data.paragraphIndent);
    }
    if (data.leadingTrim !== undefined) {
        try {
            node.leadingTrim = data.leadingTrim;
        }
        catch (e) {
            warnings.push(`leadingTrim error: ${e.message}`);
        }
    }
    if (data.maxLines !== undefined) {
        try {
            node.maxLines = data.maxLines === null ? null : Number(data.maxLines);
        }
        catch (e) {
            warnings.push(`maxLines error: ${e.message}`);
        }
    }
    if (data.textTruncation !== undefined) {
        try {
            node.textTruncation = data.textTruncation;
        }
        catch (e) {
            warnings.push(`textTruncation error: ${e.message}`);
        }
    }
    if (data.characters !== undefined) {
        node.characters = String(data.characters);
    }
    if (data.hyperlink !== undefined) {
        try {
            node.hyperlink = parseHyperlink(data.hyperlink);
        }
        catch (e) {
            warnings.push(`hyperlink error: ${e.message}`);
        }
    }
    if (data.listOptions !== undefined && node.characters.length > 0) {
        const lo = parseListOptions(data.listOptions);
        if (lo) {
            try {
                node.setRangeListOptions(0, node.characters.length, lo);
            }
            catch (e) {
                warnings.push(`listOptions error: ${e.message}`);
            }
        }
    }
    if (data.textAutoResize !== undefined) {
        node.textAutoResize = data.textAutoResize;
    }
    else if (data.width !== undefined) {
        node.textAutoResize = 'HEIGHT';
    }
    if (data.width !== undefined || data.height !== undefined) {
        const targetW = data.width !== undefined ? Number(data.width) : node.width;
        const targetH = data.height !== undefined ? Number(data.height) : Math.max(1, node.height);
        node.resize(targetW, targetH);
    }
}
function applyLayoutPropsImmediate(node, data, warnings) {
    if (!('layoutMode' in node))
        return;
    if (data.layoutMode !== undefined) {
        try {
            node.layoutMode = data.layoutMode;
            if (data.layoutMode === 'HORIZONTAL') {
                if (data.primaryAxisSizingMode !== undefined)
                    node.primaryAxisSizingMode = data.primaryAxisSizingMode;
                else if (data.width !== undefined && data.layoutSizingHorizontal === undefined)
                    node.primaryAxisSizingMode = 'FIXED';
                if (data.counterAxisSizingMode !== undefined)
                    node.counterAxisSizingMode = data.counterAxisSizingMode;
                else if (data.height !== undefined && data.layoutSizingVertical === undefined)
                    node.counterAxisSizingMode = 'FIXED';
            }
            else if (data.layoutMode === 'VERTICAL') {
                if (data.primaryAxisSizingMode !== undefined)
                    node.primaryAxisSizingMode = data.primaryAxisSizingMode;
                else if (data.height !== undefined && data.layoutSizingVertical === undefined)
                    node.primaryAxisSizingMode = 'FIXED';
                if (data.counterAxisSizingMode !== undefined)
                    node.counterAxisSizingMode = data.counterAxisSizingMode;
                else if (data.width !== undefined && data.layoutSizingHorizontal === undefined)
                    node.counterAxisSizingMode = 'FIXED';
            }
            if ((data.width !== undefined || data.height !== undefined) && 'resize' in node) {
                const w = data.width !== undefined ? Number(data.width) : node.width;
                const h = data.height !== undefined ? Number(data.height) : node.height;
                node.resize(w, h);
            }
        }
        catch (e) {
            warnings.push(`layoutMode error on ${node.name}: ${e.message}`);
        }
    }
    else {
        if (data.primaryAxisSizingMode !== undefined)
            node.primaryAxisSizingMode = data.primaryAxisSizingMode;
        if (data.counterAxisSizingMode !== undefined)
            node.counterAxisSizingMode = data.counterAxisSizingMode;
    }
    if (data.layoutWrap !== undefined) {
        try {
            node.layoutWrap = data.layoutWrap;
        }
        catch (e) {
            warnings.push(`layoutWrap error on ${node.name}: ${e.message}`);
        }
    }
    if (data.itemSpacing !== undefined) {
        node.itemSpacing = Number(data.itemSpacing);
    }
    if (data.counterAxisSpacing !== undefined) {
        try {
            node.counterAxisSpacing = Number(data.counterAxisSpacing);
        }
        catch (e) {
            warnings.push(`counterAxisSpacing error on ${node.name}: ${e.message}`);
        }
    }
    if (data.primaryAxisAlignItems !== undefined) {
        node.primaryAxisAlignItems = data.primaryAxisAlignItems;
    }
    if (data.counterAxisAlignItems !== undefined) {
        node.counterAxisAlignItems = data.counterAxisAlignItems;
    }
    if (data.padding !== undefined) {
        if (typeof data.padding === 'number') {
            const p = Number(data.padding);
            node.paddingTop = p;
            node.paddingBottom = p;
            node.paddingLeft = p;
            node.paddingRight = p;
        }
        else if (typeof data.padding === 'object' && data.padding !== null) {
            if (data.padding.top !== undefined)
                node.paddingTop = Number(data.padding.top);
            if (data.padding.bottom !== undefined)
                node.paddingBottom = Number(data.padding.bottom);
            if (data.padding.left !== undefined)
                node.paddingLeft = Number(data.padding.left);
            if (data.padding.right !== undefined)
                node.paddingRight = Number(data.padding.right);
        }
    }
    if (data.paddingTop !== undefined)
        node.paddingTop = Number(data.paddingTop);
    if (data.paddingBottom !== undefined)
        node.paddingBottom = Number(data.paddingBottom);
    if (data.paddingLeft !== undefined)
        node.paddingLeft = Number(data.paddingLeft);
    if (data.paddingRight !== undefined)
        node.paddingRight = Number(data.paddingRight);
    if (data.clipsContent !== undefined && 'clipsContent' in node) {
        node.clipsContent = Boolean(data.clipsContent);
    }
    if (data.strokesIncludedInLayout !== undefined && 'strokesIncludedInLayout' in node) {
        try {
            node.strokesIncludedInLayout = Boolean(data.strokesIncludedInLayout);
        }
        catch (e) {
            warnings.push(`strokesIncludedInLayout error on ${node.name}: ${e.message}`);
        }
    }
    if (data.itemReverseZIndex !== undefined && 'itemReverseZIndex' in node) {
        try {
            node.itemReverseZIndex = Boolean(data.itemReverseZIndex);
        }
        catch (e) {
            warnings.push(`itemReverseZIndex error on ${node.name}: ${e.message}`);
        }
    }
    if (data.minWidth !== undefined)
        node.minWidth = data.minWidth === null ? null : Number(data.minWidth);
    if (data.maxWidth !== undefined)
        node.maxWidth = data.maxWidth === null ? null : Number(data.maxWidth);
    if (data.minHeight !== undefined)
        node.minHeight = data.minHeight === null ? null : Number(data.minHeight);
    if (data.maxHeight !== undefined)
        node.maxHeight = data.maxHeight === null ? null : Number(data.maxHeight);
}
function applyDeferredLayoutSizing(node, data, warnings) {
    if (data.layoutPositioning !== undefined && 'layoutPositioning' in node) {
        try {
            node.layoutPositioning = data.layoutPositioning;
        }
        catch (e) {
            warnings.push(`layoutPositioning error on ${node.name}: ${e.message}`);
        }
    }
    if (data.layoutGrow !== undefined && 'layoutGrow' in node) {
        try {
            node.layoutGrow = Number(data.layoutGrow);
        }
        catch (e) {
            warnings.push(`layoutGrow error on ${node.name}: ${e.message}`);
        }
    }
    if (data.layoutAlign !== undefined && 'layoutAlign' in node) {
        try {
            node.layoutAlign = data.layoutAlign;
        }
        catch (e) {
            warnings.push(`layoutAlign error on ${node.name}: ${e.message}`);
        }
    }
    if (data.layoutSizingHorizontal !== undefined && 'layoutSizingHorizontal' in node) {
        try {
            node.layoutSizingHorizontal = data.layoutSizingHorizontal;
        }
        catch (e) {
            warnings.push(`layoutSizingHorizontal error on ${node.name}: ${e.message}`);
        }
    }
    if (data.layoutSizingVertical !== undefined && 'layoutSizingVertical' in node) {
        try {
            node.layoutSizingVertical = data.layoutSizingVertical;
        }
        catch (e) {
            warnings.push(`layoutSizingVertical error on ${node.name}: ${e.message}`);
        }
    }
    if (data.scrollBehavior !== undefined) {
        applyScrollBehavior(node, data.scrollBehavior, warnings);
    }
}
function applyScrollBehavior(node, behavior, warnings) {
    const upper = String(behavior).toUpperCase();
    // 1. Try setting node.scrollBehavior directly
    try {
        node.scrollBehavior = upper;
        if (node.scrollBehavior === upper) {
            node.setPluginData('scrollBehaviorMethod', 'node.scrollBehavior');
            return;
        }
    }
    catch (_e) {
        // Rejected or unsupported in this Figma Plugin API build
    }
    // 2. Fallback: set parent frame's numberOfFixedChildren so the header stays fixed in the prototype
    if ((upper === 'FIXED' || upper === 'STICKY_SCROLLS') && node.parent && 'numberOfFixedChildren' in node.parent) {
        try {
            const parent = node.parent;
            if (parent.layoutMode !== 'NONE' && 'layoutPositioning' in node && node.layoutPositioning !== 'ABSOLUTE') {
                node.layoutPositioning = 'ABSOLUTE';
            }
            parent.appendChild(node);
            if (parent.numberOfFixedChildren < parent.children.length) {
                parent.numberOfFixedChildren = parent.numberOfFixedChildren + 1;
            }
            node.setPluginData('scrollBehavior', upper);
            node.setPluginData('scrollBehaviorMethod', 'parent.numberOfFixedChildren');
            warnings.push(`scrollBehavior "${upper}" applied via parent.numberOfFixedChildren (${parent.numberOfFixedChildren}) because node.scrollBehavior is not writable in Figma Plugin API`);
            return;
        }
        catch (e) {
            warnings.push(`numberOfFixedChildren fallback failed on ${node.name}: ${e.message}`);
        }
    }
    // 3. Final fallback: store in pluginData + warn
    try {
        node.setPluginData('scrollBehavior', upper);
        node.setPluginData('scrollBehaviorMethod', 'pluginData');
        warnings.push(`scrollBehavior "${upper}" stored in pluginData only (both node.scrollBehavior and parent.numberOfFixedChildren failed)`);
    }
    catch (e) {
        warnings.push(`scrollBehavior error on ${node.name}: ${e.message}`);
    }
}
async function applyVisualAndLayerProps(node, data, warnings) {
    if (data.fillStyleId !== undefined && 'setFillStyleIdAsync' in node) {
        try {
            await node.setFillStyleIdAsync(String(data.fillStyleId));
        }
        catch (e) {
            warnings.push(`fillStyleId error on ${node.name}: ${e.message}`);
        }
    }
    if (data.effectStyleId !== undefined && 'setEffectStyleIdAsync' in node) {
        try {
            await node.setEffectStyleIdAsync(String(data.effectStyleId));
        }
        catch (e) {
            warnings.push(`effectStyleId error on ${node.name}: ${e.message}`);
        }
    }
    if (data.gridStyleId !== undefined && 'setGridStyleIdAsync' in node) {
        try {
            await node.setGridStyleIdAsync(String(data.gridStyleId));
        }
        catch (e) {
            warnings.push(`gridStyleId error on ${node.name}: ${e.message}`);
        }
    }
    const rawFills = data.fills !== undefined ? data.fills : data.fill;
    if (rawFills !== undefined && 'fills' in node) {
        const paints = parsePaints(rawFills, warnings);
        if (paints !== null) {
            try {
                node.fills = paints;
            }
            catch (e) {
                warnings.push(`fills error on ${node.name}: ${e.message}`);
            }
        }
    }
    const rawStrokes = data.strokes !== undefined ? data.strokes : data.stroke;
    if (rawStrokes !== undefined && 'strokes' in node) {
        const paints = parsePaints(rawStrokes, warnings);
        if (paints !== null) {
            try {
                node.strokes = paints;
            }
            catch (e) {
                warnings.push(`strokes error on ${node.name}: ${e.message}`);
            }
        }
    }
    if (data.strokeWeight !== undefined && 'strokeWeight' in node) {
        try {
            node.strokeWeight = Number(data.strokeWeight);
        }
        catch (e) {
            warnings.push(`strokeWeight error on ${node.name}: ${e.message}`);
        }
    }
    if (data.strokeAlign !== undefined && 'strokeAlign' in node) {
        try {
            node.strokeAlign = data.strokeAlign;
        }
        catch (e) {
            warnings.push(`strokeAlign error on ${node.name}: ${e.message}`);
        }
    }
    if (data.dashPattern !== undefined && 'dashPattern' in node) {
        try {
            node.dashPattern = data.dashPattern.map(Number);
        }
        catch (e) {
            warnings.push(`dashPattern error on ${node.name}: ${e.message}`);
        }
    }
    if (data.strokeTopWeight !== undefined && 'strokeTopWeight' in node) {
        node.strokeTopWeight = Number(data.strokeTopWeight);
    }
    if (data.strokeRightWeight !== undefined && 'strokeRightWeight' in node) {
        node.strokeRightWeight = Number(data.strokeRightWeight);
    }
    if (data.strokeBottomWeight !== undefined && 'strokeBottomWeight' in node) {
        node.strokeBottomWeight = Number(data.strokeBottomWeight);
    }
    if (data.strokeLeftWeight !== undefined && 'strokeLeftWeight' in node) {
        node.strokeLeftWeight = Number(data.strokeLeftWeight);
    }
    if (data.cornerRadius !== undefined && 'cornerRadius' in node) {
        try {
            node.cornerRadius = Number(data.cornerRadius);
        }
        catch (e) {
            warnings.push(`cornerRadius error on ${node.name}: ${e.message}`);
        }
    }
    if (data.topLeftRadius !== undefined && 'topLeftRadius' in node) {
        node.topLeftRadius = Number(data.topLeftRadius);
    }
    if (data.topRightRadius !== undefined && 'topRightRadius' in node) {
        node.topRightRadius = Number(data.topRightRadius);
    }
    if (data.bottomLeftRadius !== undefined && 'bottomLeftRadius' in node) {
        node.bottomLeftRadius = Number(data.bottomLeftRadius);
    }
    if (data.bottomRightRadius !== undefined && 'bottomRightRadius' in node) {
        node.bottomRightRadius = Number(data.bottomRightRadius);
    }
    if (data.effects !== undefined && 'effects' in node) {
        try {
            node.effects = parseEffects(data.effects, warnings);
        }
        catch (e) {
            warnings.push(`effects error on ${node.name}: ${e.message}`);
        }
    }
    if (data.layoutGrids !== undefined && 'layoutGrids' in node) {
        try {
            node.layoutGrids = parseLayoutGrids(data.layoutGrids, warnings);
        }
        catch (e) {
            warnings.push(`layoutGrids error on ${node.name}: ${e.message}`);
        }
    }
    if (data.overflowDirection !== undefined && 'overflowDirection' in node) {
        try {
            node.overflowDirection = data.overflowDirection;
        }
        catch (e) {
            warnings.push(`overflowDirection error on ${node.name}: ${e.message}`);
        }
    }
    if (data.constraints !== undefined && 'constraints' in node) {
        try {
            node.constraints = {
                horizontal: data.constraints.horizontal ?? node.constraints.horizontal,
                vertical: data.constraints.vertical ?? node.constraints.vertical,
            };
        }
        catch (e) {
            warnings.push(`constraints error on ${node.name}: ${e.message}`);
        }
    }
    if (data.isMask !== undefined && 'isMask' in node) {
        node.isMask = Boolean(data.isMask);
    }
    if (data.opacity !== undefined && 'opacity' in node) {
        node.opacity = Number(data.opacity);
    }
    if (data.blendMode !== undefined && 'blendMode' in node) {
        node.blendMode = data.blendMode;
    }
    if (data.rotation !== undefined && 'rotation' in node) {
        node.rotation = Number(data.rotation);
    }
    if (data.visible !== undefined && 'visible' in node) {
        node.visible = Boolean(data.visible);
    }
    if (data.locked !== undefined && 'locked' in node) {
        node.locked = Boolean(data.locked);
    }
}
function findPageOfNode(node) {
    let cur = node;
    while (cur) {
        if (cur.type === 'PAGE')
            return cur;
        cur = cur.parent;
    }
    return null;
}
function resolveTargetPage(pageId) {
    if (!pageId)
        return figma.currentPage;
    const page = figma.getNodeById(pageId);
    if (!page || page.type !== 'PAGE') {
        throw new Error(`Invalid pageId: ${pageId}`);
    }
    return page;
}
async function getStyleByIdSafe(styleId) {
    if (typeof figma.getStyleByIdAsync === 'function') {
        return await figma.getStyleByIdAsync(styleId);
    }
    return figma.getStyleById(styleId);
}
// --- PAGE LOGIC ---
async function handleListPages() {
    return figma.root.children
        .filter(page => !page.removed)
        .map(page => ({
        id: page.id,
        name: page.name,
        type: 'PAGE',
        topLevelFrames: page.children
            .filter(n => !n.removed && n.type === 'FRAME')
            .map(f => ({
            id: f.id,
            name: f.name,
            width: f.width,
            height: f.height,
        })),
    }));
}
async function handleCreatePage(args) {
    const { name = 'New Page' } = args || {};
    try {
        const page = figma.createPage();
        page.name = String(name);
        return {
            summary: `Created page "${page.name}"`,
            changedIds: [page.id],
            pageId: page.id,
            name: page.name,
        };
    }
    catch (err) {
        throw wrapPlanLimitError(err);
    }
}
async function switchCurrentPage(page) {
    if (typeof figma.setCurrentPageAsync === 'function') {
        await figma.setCurrentPageAsync(page);
    }
    else {
        figma.currentPage = page;
    }
}
async function handleSetCurrentPage(args) {
    const { pageId, name } = args || {};
    let page;
    if (pageId) {
        const found = figma.getNodeById(pageId);
        if (found && found.type === 'PAGE')
            page = found;
    }
    else if (name) {
        page = figma.root.children.find(p => p.name === name);
    }
    if (!page) {
        throw new NotFoundError(`Not found: ${pageId || name || ''}`);
    }
    await switchCurrentPage(page);
    sendPluginState('plugin_state');
    return {
        summary: `Switched current page to "${page.name}"`,
        pageId: page.id,
        name: page.name,
    };
}
async function handleRenamePage(args) {
    const { pageId, name } = args || {};
    if (!name)
        throw new Error('name is required');
    const page = pageId ? figma.getNodeById(pageId) : figma.currentPage;
    if (!page || page.type !== 'PAGE') {
        throw new Error(`Invalid pageId: ${pageId}`);
    }
    page.name = String(name);
    sendPluginState('plugin_state');
    return {
        summary: `Renamed page to "${page.name}"`,
        changedIds: [page.id],
        pageId: page.id,
        name: page.name,
    };
}
async function handleDeletePage(args) {
    const { pageId } = args || {};
    if (!pageId)
        throw new Error('pageId is required');
    const page = figma.getNodeById(pageId);
    if (!page || page.type !== 'PAGE') {
        throw new NotFoundError(`Not found: ${pageId}`);
    }
    if (figma.root.children.length <= 1) {
        throw new Error('Cannot delete the only page');
    }
    if (page === figma.currentPage) {
        const other = figma.root.children.find(p => p.id !== page.id);
        await switchCurrentPage(other);
    }
    page.remove();
    sendPluginState('plugin_state');
    return {
        summary: `Deleted page ${pageId}`,
        changedIds: [],
        pageId,
        status: 'deleted',
    };
}
async function handleReorderPages(args) {
    const { pageId, index } = args || {};
    const page = figma.getNodeById(pageId);
    if (!page || page.type !== 'PAGE')
        throw new Error(`Invalid pageId: ${pageId}`);
    const targetIdx = Math.max(0, Math.min(Number(index ?? 0), figma.root.children.length - 1));
    figma.root.insertChild(targetIdx, page);
    return {
        summary: `Moved page "${page.name}" to index ${targetIdx}`,
        pageId: page.id,
        index: figma.root.children.indexOf(page),
    };
}
async function handleSetPageBackground(args) {
    const { pageId, color } = args || {};
    const page = pageId ? resolveTargetPage(pageId) : figma.currentPage;
    const paint = createSolidPaint(color);
    if (!paint)
        throw new Error(`Invalid color: ${JSON.stringify(color)}`);
    page.backgrounds = [paint];
    return {
        summary: `Updated background on page "${page.name}"`,
        changedIds: [page.id],
        pageId: page.id,
        backgrounds: safeMixed(page.backgrounds),
    };
}
// --- FONTS LOGIC ---
async function handleListAvailableFonts(args) {
    const { query } = args || {};
    const fonts = await figma.listAvailableFontsAsync();
    const q = query ? String(query).toLowerCase() : null;
    const filtered = q
        ? fonts.filter(f => f.fontName.family.toLowerCase().includes(q) ||
            f.fontName.style.toLowerCase().includes(q))
        : fonts;
    const byFamily = new Map();
    for (const f of filtered) {
        const fam = f.fontName.family;
        if (!byFamily.has(fam))
            byFamily.set(fam, []);
        byFamily.get(fam).push(f.fontName.style);
    }
    const grouped = Array.from(byFamily.entries()).map(([family, styles]) => ({ family, styles }));
    return {
        fonts: grouped,
        totalFamilies: grouped.length,
        totalFonts: filtered.length,
    };
}
async function handleCheckFonts(args) {
    const { fonts } = args || {};
    if (!Array.isArray(fonts))
        throw new Error('fonts must be an array');
    const results = [];
    for (const f of fonts) {
        const family = String(f.family || '');
        const style = String(f.style || 'Regular');
        try {
            await figma.loadFontAsync({ family, style });
            results.push({ family, style, ok: true });
        }
        catch (e) {
            results.push({ family, style, ok: false, error: e.message || String(e) });
        }
    }
    return {
        results,
        allOk: results.every(r => r.ok),
    };
}
// --- READ LOGIC ---
function resolveNode(args) {
    if (args && args.nodeId) {
        return figma.getNodeById(args.nodeId);
    }
    if (args && args.nodeName) {
        const found = figma.root.findOne(n => n.name === args.nodeName);
        if (found)
            return found;
    }
    if (figma.currentPage.selection.length > 0) {
        return figma.currentPage.selection[0];
    }
    return null;
}
async function handleGetNode(args) {
    const node = resolveNode(args);
    if (!node) {
        throw new NotFoundError(`Not found: ${args?.nodeId || args?.nodeName || 'selection'}`);
    }
    const maxDepth = args?.depth !== undefined ? Number(args.depth) : 6;
    const maxSize = 500;
    let nodeCount = 0;
    function serialize(n, currentDepth) {
        nodeCount++;
        if (nodeCount > maxSize) {
            return { id: n.id, name: n.name, type: n.type, _warning: 'Max size reached, truncated.' };
        }
        const data = { id: n.id, name: n.name, type: n.type };
        if ('x' in n)
            data.x = safeMixed(n.x);
        if ('y' in n)
            data.y = safeMixed(n.y);
        if ('width' in n)
            data.width = safeMixed(n.width);
        if ('height' in n)
            data.height = safeMixed(n.height);
        if ('layoutMode' in n)
            data.layoutMode = safeMixed(n.layoutMode);
        if ('layoutSizingHorizontal' in n)
            data.layoutSizingHorizontal = safeMixed(n.layoutSizingHorizontal);
        if ('layoutSizingVertical' in n)
            data.layoutSizingVertical = safeMixed(n.layoutSizingVertical);
        if ('layoutGrow' in n)
            data.layoutGrow = safeMixed(n.layoutGrow);
        if ('layoutAlign' in n)
            data.layoutAlign = safeMixed(n.layoutAlign);
        if ('strokesIncludedInLayout' in n)
            data.strokesIncludedInLayout = safeMixed(n.strokesIncludedInLayout);
        if ('itemReverseZIndex' in n)
            data.itemReverseZIndex = safeMixed(n.itemReverseZIndex);
        if ('numberOfFixedChildren' in n)
            data.numberOfFixedChildren = safeMixed(n.numberOfFixedChildren);
        if ('scrollBehavior' in n)
            data.scrollBehavior = safeMixed(n.scrollBehavior);
        else if ('getPluginData' in n && n.getPluginData('scrollBehavior')) {
            data.scrollBehavior = n.getPluginData('scrollBehavior');
        }
        if ('fills' in n)
            data.fills = safeMixed(n.fills);
        if ('strokes' in n)
            data.strokes = safeMixed(n.strokes);
        if ('effects' in n)
            data.effects = safeMixed(n.effects);
        if ('cornerRadius' in n)
            data.cornerRadius = safeMixed(n.cornerRadius);
        if ('boundVariables' in n && n.boundVariables && Object.keys(n.boundVariables).length > 0) {
            data.boundVariables = safeMixed(n.boundVariables);
        }
        if ('fillStyleId' in n && n.fillStyleId)
            data.fillStyleId = safeMixed(n.fillStyleId);
        if ('strokeStyleId' in n && n.strokeStyleId)
            data.strokeStyleId = safeMixed(n.strokeStyleId);
        if ('effectStyleId' in n && n.effectStyleId)
            data.effectStyleId = safeMixed(n.effectStyleId);
        if ('gridStyleId' in n && n.gridStyleId)
            data.gridStyleId = safeMixed(n.gridStyleId);
        if ('textStyleId' in n && n.textStyleId)
            data.textStyleId = safeMixed(n.textStyleId);
        if (n.type === 'TEXT' && 'characters' in n) {
            data.characters = safeMixed(n.characters);
            data.fontSize = safeMixed(n.fontSize);
            data.fontName = safeMixed(n.fontName);
            data.lineHeight = safeMixed(n.lineHeight);
            data.letterSpacing = safeMixed(n.letterSpacing);
            data.textAutoResize = safeMixed(n.textAutoResize);
            data.textAlignHorizontal = safeMixed(n.textAlignHorizontal);
            data.textAlignVertical = safeMixed(n.textAlignVertical);
            data.paragraphIndent = safeMixed(n.paragraphIndent);
            data.paragraphSpacing = safeMixed(n.paragraphSpacing);
        }
        if ('children' in n && currentDepth < maxDepth) {
            data.children = n.children.map(c => serialize(c, currentDepth + 1));
        }
        else if ('children' in n) {
            data._childrenOmitted = true;
        }
        return data;
    }
    return serialize(node, 0);
}
async function handleGetVariableDefs() {
    const variables = await figma.variables.getLocalVariablesAsync();
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    const paintStyles = figma.getLocalPaintStyles().map(s => ({
        id: s.id,
        name: s.name,
        paints: safeMixed(s.paints),
    }));
    const textStyles = figma.getLocalTextStyles().map(s => ({
        id: s.id,
        name: s.name,
        fontName: safeMixed(s.fontName),
        fontSize: safeMixed(s.fontSize),
        letterSpacing: safeMixed(s.letterSpacing),
        lineHeight: safeMixed(s.lineHeight),
    }));
    return {
        collections: collections.map(c => ({ id: c.id, name: c.name, modes: c.modes })),
        variables: variables.map(v => ({ id: v.id, name: v.name, type: v.resolvedType, valuesByMode: v.valuesByMode })),
        paintStyles,
        textStyles,
    };
}
async function handleListVariables(args) {
    const { collectionId } = args || {};
    const allCollections = await figma.variables.getLocalVariableCollectionsAsync();
    const allVariables = await figma.variables.getLocalVariablesAsync();
    const collections = collectionId
        ? allCollections.filter(c => c.id === collectionId)
        : allCollections;
    const variables = collectionId
        ? allVariables.filter(v => v.variableCollectionId === collectionId)
        : allVariables;
    return {
        collections: collections.map(c => ({
            id: c.id,
            name: c.name,
            defaultModeId: c.defaultModeId,
            modes: c.modes,
            variableIds: c.variableIds,
        })),
        variables: variables.map(v => ({
            id: v.id,
            name: v.name,
            key: v.key,
            resolvedType: v.resolvedType,
            variableCollectionId: v.variableCollectionId,
            valuesByMode: v.valuesByMode,
            scopes: v.scopes,
            codeSyntax: v.codeSyntax,
        })),
    };
}
async function handleListStyles(args) {
    const filterType = args?.type ? String(args.type).toUpperCase() : null;
    const styles = [];
    if (!filterType || filterType === 'PAINT') {
        const paintStyles = typeof figma.getLocalPaintStylesAsync === 'function'
            ? await figma.getLocalPaintStylesAsync()
            : figma.getLocalPaintStyles();
        for (const s of paintStyles) {
            styles.push({ id: s.id, name: s.name, type: 'PAINT', paints: safeMixed(s.paints) });
        }
    }
    if (!filterType || filterType === 'TEXT') {
        const textStyles = typeof figma.getLocalTextStylesAsync === 'function'
            ? await figma.getLocalTextStylesAsync()
            : figma.getLocalTextStyles();
        for (const s of textStyles) {
            styles.push({
                id: s.id,
                name: s.name,
                type: 'TEXT',
                fontName: safeMixed(s.fontName),
                fontSize: safeMixed(s.fontSize),
                lineHeight: safeMixed(s.lineHeight),
                letterSpacing: safeMixed(s.letterSpacing),
            });
        }
    }
    if (!filterType || filterType === 'EFFECT') {
        const effectStyles = typeof figma.getLocalEffectStylesAsync === 'function'
            ? await figma.getLocalEffectStylesAsync()
            : figma.getLocalEffectStyles();
        for (const s of effectStyles) {
            styles.push({ id: s.id, name: s.name, type: 'EFFECT', effects: safeMixed(s.effects) });
        }
    }
    if (!filterType || filterType === 'GRID') {
        const gridStyles = typeof figma.getLocalGridStylesAsync === 'function'
            ? await figma.getLocalGridStylesAsync()
            : figma.getLocalGridStyles();
        for (const s of gridStyles) {
            styles.push({ id: s.id, name: s.name, type: 'GRID', layoutGrids: safeMixed(s.layoutGrids) });
        }
    }
    return { styles, count: styles.length };
}
async function handleListComponents(args) {
    const { pageId } = args || {};
    const root = pageId ? resolveTargetPage(pageId) : figma.root;
    const found = root.findAll(n => n.type === 'COMPONENT' || n.type === 'COMPONENT_SET');
    const componentSets = [];
    const components = [];
    for (const n of found) {
        if (n.type === 'COMPONENT_SET') {
            const cs = n;
            componentSets.push({
                id: cs.id,
                name: cs.name,
                type: cs.type,
                pageId: findPageOfNode(cs)?.id ?? null,
                variantGroupProperties: safeMixed(cs.variantGroupProperties),
                componentPropertyDefinitions: safeMixed(cs.componentPropertyDefinitions),
                variants: cs.children.map(c => ({ id: c.id, name: c.name })),
            });
        }
        else if (n.type === 'COMPONENT') {
            const comp = n;
            const isVariant = comp.parent?.type === 'COMPONENT_SET';
            components.push({
                id: comp.id,
                name: comp.name,
                type: comp.type,
                parentId: comp.parent?.id ?? null,
                pageId: findPageOfNode(comp)?.id ?? null,
                isVariant,
                componentPropertyDefinitions: isVariant ? undefined : safeMixed(comp.componentPropertyDefinitions),
            });
        }
    }
    return {
        componentSets,
        components,
        totalCount: componentSets.length + components.length,
    };
}
async function handleGetScreenshot(args) {
    const node = resolveNode(args);
    if (!node)
        throw new Error('No node found or selected to screenshot');
    if (node.type === 'DOCUMENT' || node.type === 'PAGE') {
        throw new Error('Cannot export document or page directly. Select a frame.');
    }
    const bytes = await node.exportAsync({ format: 'PNG' });
    const base64 = figma.base64Encode(bytes);
    return { imageBase64: base64, nodeId: node.id };
}
// --- WRITE LOGIC ---
async function handleCreateNodes(args) {
    const { parentId, pageId, node: jsonNode } = args;
    if (!jsonNode)
        throw new Error('node definition is required');
    const warnings = [];
    const createdIds = [];
    const postAppendTasks = [];
    const targetPage = resolveTargetPage(pageId);
    let parent = null;
    if (parentId) {
        parent = figma.getNodeById(parentId);
        if (!parent) {
            warnings.push(`Parent ID ${parentId} not found. Using ${pageId ? `page ${targetPage.name}` : 'currentPage'}.`);
        }
    }
    if (!parent)
        parent = targetPage;
    async function build(data) {
        if (!data || typeof data !== 'object') {
            warnings.push('Invalid node object encountered.');
            return null;
        }
        let n;
        try {
            if (data.type === 'FRAME')
                n = figma.createFrame();
            else if (data.type === 'COMPONENT')
                n = figma.createComponent();
            else if (data.type === 'RECTANGLE')
                n = figma.createRectangle();
            else if (data.type === 'ELLIPSE')
                n = figma.createEllipse();
            else if (data.type === 'LINE')
                n = figma.createLine();
            else if (data.type === 'VECTOR')
                n = figma.createVector();
            else if (data.type === 'TEXT')
                n = figma.createText();
            else {
                warnings.push(`Unsupported node type: ${data.type}`);
                return null;
            }
        }
        catch (e) {
            warnings.push(`Failed to create node (${data.type}): ${e.message}`);
            return null;
        }
        createdIds.push(n.id);
        if (data.name !== undefined)
            n.name = String(data.name);
        if (n.type === 'TEXT') {
            try {
                await applyTextProperties(n, data, warnings, false);
            }
            catch (e) {
                warnings.push(`Text error on ${n.name}: ${e.message}`);
            }
        }
        else if (n.type === 'LINE') {
            try {
                if (data.width !== undefined) {
                    n.resize(Number(data.width), 0);
                }
            }
            catch (e) {
                warnings.push(`LINE resize error on ${n.name}: ${e.message}`);
            }
        }
        else if (n.type === 'VECTOR') {
            try {
                const rawPaths = data.vectorPaths || data.paths;
                const singlePath = data.path ?? data.d ?? data.svgPath ?? data.data;
                if (Array.isArray(rawPaths)) {
                    n.vectorPaths = rawPaths.map((p) => typeof p === 'string'
                        ? { windingRule: data.windingRule || 'NONZERO', data: p }
                        : { windingRule: p.windingRule || 'NONZERO', data: String(p.data) });
                }
                else if (typeof singlePath === 'string') {
                    n.vectorPaths = [
                        { windingRule: data.windingRule || 'NONZERO', data: singlePath },
                    ];
                }
                if (data.width !== undefined || data.height !== undefined) {
                    const w = data.width !== undefined ? Number(data.width) : n.width;
                    const h = data.height !== undefined ? Number(data.height) : n.height;
                    if (w > 0 && h > 0)
                        n.resize(w, h);
                }
            }
            catch (e) {
                warnings.push(`VECTOR path error on ${n.name}: ${e.message}`);
            }
        }
        else {
            if (data.width !== undefined || data.height !== undefined) {
                try {
                    const w = data.width !== undefined ? Number(data.width) : n.width;
                    const h = data.height !== undefined ? Number(data.height) : n.height;
                    n.resize(w, h);
                }
                catch (e) {
                    warnings.push(`Resize error on ${n.name}: ${e.message}`);
                }
            }
        }
        if (data.x !== undefined)
            n.x = Number(data.x);
        if (data.y !== undefined)
            n.y = Number(data.y);
        applyLayoutPropsImmediate(n, data, warnings);
        await applyVisualAndLayerProps(n, data, warnings);
        if (data.layoutSizingHorizontal !== undefined ||
            data.layoutSizingVertical !== undefined ||
            data.layoutPositioning !== undefined ||
            data.layoutGrow !== undefined ||
            data.layoutAlign !== undefined ||
            data.scrollBehavior !== undefined) {
            postAppendTasks.push(() => applyDeferredLayoutSizing(n, data, warnings));
        }
        if (Array.isArray(data.children) && 'appendChild' in n) {
            for (const c of data.children) {
                const childNode = await build(c);
                if (childNode) {
                    try {
                        n.appendChild(childNode);
                    }
                    catch (e) {
                        warnings.push(`Failed appending child ${childNode.name} to ${n.name}: ${e.message}`);
                    }
                }
            }
        }
        return n;
    }
    const rootNode = await build(jsonNode);
    if (!rootNode)
        throw new Error('Failed to build root node.');
    if ('appendChild' in parent) {
        parent.appendChild(rootNode);
    }
    for (const task of postAppendTasks) {
        task();
    }
    const rootPage = findPageOfNode(rootNode);
    if (rootPage && rootPage === figma.currentPage) {
        figma.currentPage.selection = [rootNode];
        figma.viewport.scrollAndZoomIntoView([rootNode]);
    }
    return {
        summary: `Created ${createdIds.length} nodes`,
        changedIds: createdIds,
        rootId: rootNode.id,
        createdIds,
        warnings,
    };
}
async function handleUpdateNodes(args) {
    const { patches } = args;
    if (!Array.isArray(patches))
        throw new Error('patches must be an array');
    // Verify every node exists before mutating anything
    for (const patch of patches) {
        if (!patch?.id)
            continue;
        const exists = figma.getNodeById(patch.id);
        if (!exists) {
            throw new NotFoundError(`Not found: ${patch.id}`);
        }
    }
    const results = [];
    for (const patch of patches) {
        const { id, ...fields } = patch;
        if (!id)
            continue;
        const node = figma.getNodeById(id);
        if (!node) {
            results.push({ id, status: 'not_found' });
            continue;
        }
        const warnings = [];
        try {
            if (fields.name !== undefined)
                node.name = String(fields.name);
            if (fields.x !== undefined)
                node.x = Number(fields.x);
            if (fields.y !== undefined)
                node.y = Number(fields.y);
            if (node.type === 'TEXT') {
                await applyTextProperties(node, fields, warnings, true);
            }
            else if (node.type === 'LINE') {
                if (fields.width !== undefined) {
                    node.resize(Number(fields.width), 0);
                }
            }
            else if (fields.width !== undefined || fields.height !== undefined) {
                if ('resize' in node) {
                    const w = fields.width !== undefined ? Number(fields.width) : node.width;
                    const h = fields.height !== undefined ? Number(fields.height) : node.height;
                    node.resize(w, h);
                }
            }
            if (node.type === 'VECTOR') {
                const rawPaths = fields.vectorPaths || fields.paths;
                const singlePath = fields.path ?? fields.d ?? fields.svgPath ?? fields.data;
                if (Array.isArray(rawPaths)) {
                    node.vectorPaths = rawPaths.map((p) => typeof p === 'string'
                        ? { windingRule: fields.windingRule || 'NONZERO', data: p }
                        : { windingRule: p.windingRule || 'NONZERO', data: String(p.data) });
                }
                else if (typeof singlePath === 'string') {
                    node.vectorPaths = [
                        { windingRule: fields.windingRule || 'NONZERO', data: singlePath },
                    ];
                }
            }
            applyLayoutPropsImmediate(node, fields, warnings);
            applyDeferredLayoutSizing(node, fields, warnings);
            const rawFills = fields.fills !== undefined ? fields.fills : fields.fill;
            if (rawFills !== undefined && 'fills' in node) {
                const parsed = parsePaints(rawFills, warnings);
                if (parsed === null) {
                    results.push({ id, status: 'error', message: 'Invalid fill ' + JSON.stringify(rawFills), warnings });
                    continue;
                }
            }
            await applyVisualAndLayerProps(node, fields, warnings);
            results.push(warnings.length > 0 ? { id, status: 'updated', warnings } : { id, status: 'updated' });
        }
        catch (e) {
            results.push({ id, status: 'error', message: e.message, warnings });
        }
    }
    return {
        summary: `Updated ${results.length} nodes`,
        changedIds: results.map(r => r.id).filter(Boolean),
        results,
    };
}
async function handleSetTextRanges(args) {
    const { nodeId, ranges } = args || {};
    const node = figma.getNodeById(nodeId);
    if (!node || node.type !== 'TEXT')
        throw new Error(`Node ${nodeId} is not a TEXT node`);
    if (!Array.isArray(ranges))
        throw new Error('ranges must be an array');
    const textNode = node;
    await loadExistingTextFonts(textNode);
    const warnings = [];
    for (const r of ranges) {
        const start = Math.max(0, Number(r.start ?? 0));
        const end = Math.min(textNode.characters.length, Number(r.end ?? textNode.characters.length));
        if (end <= start)
            continue;
        if (r.fontName !== undefined) {
            const loaded = await loadFontWithFallback(r.fontName?.family || 'Inter', r.fontName?.style || 'Regular');
            if (loaded.warning)
                warnings.push(loaded.warning);
            textNode.setRangeFontName(start, end, loaded.fontName);
        }
        if (r.fontSize !== undefined) {
            textNode.setRangeFontSize(start, end, Number(r.fontSize));
        }
        const rawFills = r.fills !== undefined ? r.fills : r.fill;
        if (rawFills !== undefined) {
            const paints = parsePaints(rawFills, warnings);
            if (paints !== null)
                textNode.setRangeFills(start, end, paints);
        }
        if (r.textDecoration !== undefined) {
            textNode.setRangeTextDecoration(start, end, r.textDecoration);
        }
        if (r.hyperlink !== undefined) {
            textNode.setRangeHyperlink(start, end, parseHyperlink(r.hyperlink));
        }
        if (r.letterSpacing !== undefined) {
            const ls = parseLetterSpacing(r.letterSpacing);
            if (ls)
                textNode.setRangeLetterSpacing(start, end, ls);
        }
        if (r.lineHeight !== undefined) {
            const lh = parseLineHeight(r.lineHeight);
            if (lh)
                textNode.setRangeLineHeight(start, end, lh);
        }
        if (r.listOptions !== undefined) {
            const lo = parseListOptions(r.listOptions);
            if (lo)
                textNode.setRangeListOptions(start, end, lo);
        }
        if (r.textCase !== undefined) {
            textNode.setRangeTextCase(start, end, r.textCase);
        }
        if (r.paragraphIndent !== undefined) {
            textNode.setRangeParagraphIndent(start, end, Number(r.paragraphIndent));
        }
        if (r.paragraphSpacing !== undefined) {
            textNode.setRangeParagraphSpacing(start, end, Number(r.paragraphSpacing));
        }
    }
    return {
        summary: `Applied ${ranges.length} text range(s) on ${nodeId}`,
        changedIds: [nodeId],
        nodeId,
        rangeCount: ranges.length,
        warnings,
    };
}
async function handleDeleteNodes(args) {
    const { ids } = args;
    if (!Array.isArray(ids))
        throw new Error('ids must be an array');
    const resolved = ids.map((id) => ({
        id,
        node: figma.getNodeById(id),
    }));
    const missing = resolved.find(item => !item.node);
    if (missing) {
        const results = resolved.map(item => ({
            id: item.id,
            status: item.node ? 'found' : 'not_found',
        }));
        throw new NotFoundError(`Not found: ${missing.id}`, results);
    }
    const results = [];
    for (const item of resolved) {
        const node = item.node;
        if (node.type === 'PAGE' && node === figma.currentPage) {
            const other = figma.root.children.find(p => p.id !== node.id);
            if (other) {
                await switchCurrentPage(other);
            }
        }
        node.remove();
        results.push({ id: item.id, status: 'deleted' });
    }
    return { summary: `Deleted ${ids.length} nodes`, changedIds: [], results };
}
async function handleDuplicateNodes(args) {
    const { ids } = args;
    if (!Array.isArray(ids))
        throw new Error('ids must be an array');
    const results = [];
    for (const id of ids) {
        const node = figma.getNodeById(id);
        if (node && 'clone' in node) {
            const cloned = node.clone();
            if ('x' in cloned)
                cloned.x += 50;
            if ('y' in cloned)
                cloned.y += 50;
            results.push({ originalId: id, newId: cloned.id });
        }
        else {
            results.push({ originalId: id, status: 'failed_to_clone' });
        }
    }
    return { summary: `Duplicated ${results.length} nodes`, changedIds: results.map(r => r.newId).filter(Boolean), results };
}
async function handleReorderNodes(args) {
    const { nodeId, action } = args;
    const node = figma.getNodeById(nodeId);
    if (!node || !node.parent)
        throw new Error('Invalid nodeId or node has no parent');
    const parent = node.parent;
    const index = parent.children.indexOf(node);
    if (index === -1)
        throw new Error('Node not found in parent');
    switch (action) {
        case 'bringToFront':
            parent.appendChild(node);
            break;
        case 'sendToBack':
            parent.insertChild(0, node);
            break;
        case 'bringForward':
            if (index < parent.children.length - 1) {
                parent.insertChild(index + 1, node);
            }
            break;
        case 'sendBackward':
            if (index > 0) {
                parent.insertChild(index - 1, node);
            }
            break;
        default:
            throw new Error('Invalid action: ' + action);
    }
    return { summary: `Reordered node ${nodeId} (${action})`, changedIds: [nodeId] };
}
// --- STRUCTURE LOGIC ---
async function handleMoveNodes(args) {
    const { nodeIds, parentId, index } = args || {};
    if (!Array.isArray(nodeIds) || nodeIds.length === 0)
        throw new Error('nodeIds array required');
    const parent = figma.getNodeById(parentId);
    if (!parent || !('appendChild' in parent))
        throw new Error(`Invalid parentId: ${parentId}`);
    const movedIds = [];
    for (let i = 0; i < nodeIds.length; i++) {
        const node = figma.getNodeById(nodeIds[i]);
        if (!node || node.type === 'PAGE' || node.type === 'DOCUMENT')
            continue;
        if (index !== undefined && 'insertChild' in parent) {
            const idx = Math.max(0, Math.min(Number(index) + i, parent.children.length));
            parent.insertChild(idx, node);
        }
        else {
            parent.appendChild(node);
        }
        movedIds.push(node.id);
    }
    return {
        summary: `Moved ${movedIds.length} nodes into ${parent.name}`,
        changedIds: movedIds,
        parentId: parent.id,
    };
}
async function handleGroupNodes(args) {
    const { nodeIds, name } = args || {};
    if (!Array.isArray(nodeIds) || nodeIds.length === 0)
        throw new Error('nodeIds array required');
    const nodes = nodeIds.map((id) => figma.getNodeById(id)).filter(Boolean);
    if (nodes.length === 0)
        throw new Error('No valid nodes found');
    const parent = (nodes[0].parent && 'appendChild' in nodes[0].parent ? nodes[0].parent : figma.currentPage);
    const group = figma.group(nodes, parent);
    if (name)
        group.name = String(name);
    return {
        summary: `Grouped ${nodes.length} nodes into "${group.name}"`,
        changedIds: [group.id],
        groupId: group.id,
        rootId: group.id,
    };
}
async function handleUngroupNodes(args) {
    const { nodeIds, groupId } = args || {};
    const ids = Array.isArray(nodeIds) ? nodeIds : groupId ? [groupId] : [];
    if (ids.length === 0)
        throw new Error('nodeIds or groupId required');
    const ungroupedIds = [];
    for (const id of ids) {
        const node = figma.getNodeById(id);
        if (node && 'children' in node) {
            const children = figma.ungroup(node);
            for (const c of children)
                ungroupedIds.push(c.id);
        }
    }
    return {
        summary: `Ungrouped into ${ungroupedIds.length} nodes`,
        changedIds: ungroupedIds,
        nodeIds: ungroupedIds,
    };
}
async function handleCreateSection(args) {
    const { pageId, name = 'Section', x = 0, y = 0, width = 800, height = 600, fill, fills } = args || {};
    const page = resolveTargetPage(pageId);
    const section = figma.createSection();
    section.name = String(name);
    section.x = Number(x);
    section.y = Number(y);
    section.resizeWithoutConstraints(Number(width), Number(height));
    const rawFills = fills !== undefined ? fills : fill;
    if (rawFills !== undefined) {
        const paints = parsePaints(rawFills);
        if (paints !== null)
            section.fills = paints;
    }
    page.appendChild(section);
    return {
        summary: `Created section "${section.name}"`,
        changedIds: [section.id],
        sectionId: section.id,
        rootId: section.id,
    };
}
async function handleBooleanOperation(args) {
    const { nodeIds, op = 'UNION', name } = args || {};
    if (!Array.isArray(nodeIds) || nodeIds.length < 2) {
        throw new Error('Need at least 2 nodeIds for boolean_operation');
    }
    const nodes = nodeIds.map((id) => figma.getNodeById(id)).filter(Boolean);
    if (nodes.length < 2)
        throw new Error('Could not find at least 2 valid nodes');
    const parent = (nodes[0].parent && 'appendChild' in nodes[0].parent ? nodes[0].parent : figma.currentPage);
    const upperOp = String(op).toUpperCase();
    let result;
    if (upperOp === 'UNION')
        result = figma.union(nodes, parent);
    else if (upperOp === 'SUBTRACT')
        result = figma.subtract(nodes, parent);
    else if (upperOp === 'INTERSECT')
        result = figma.intersect(nodes, parent);
    else if (upperOp === 'EXCLUDE')
        result = figma.exclude(nodes, parent);
    else
        throw new Error(`Unsupported boolean op: ${op}`);
    if (name)
        result.name = String(name);
    return {
        summary: `Boolean ${upperOp} created "${result.name}"`,
        changedIds: [result.id],
        nodeId: result.id,
        rootId: result.id,
    };
}
async function handleFlattenNodes(args) {
    const { nodeIds, name } = args || {};
    if (!Array.isArray(nodeIds) || nodeIds.length === 0)
        throw new Error('nodeIds array required');
    const nodes = nodeIds.map((id) => figma.getNodeById(id)).filter(Boolean);
    if (nodes.length === 0)
        throw new Error('No valid nodes found');
    const parent = (nodes[0].parent && 'appendChild' in nodes[0].parent ? nodes[0].parent : figma.currentPage);
    const vector = figma.flatten(nodes, parent);
    if (name)
        vector.name = String(name);
    return {
        summary: `Flattened ${nodes.length} nodes into vector "${vector.name}"`,
        changedIds: [vector.id],
        nodeId: vector.id,
        rootId: vector.id,
    };
}
async function handleCloneTo(args) {
    const { nodeId, parentId, pageId, x, y } = args || {};
    const node = figma.getNodeById(nodeId);
    if (!node || !('clone' in node))
        throw new Error(`Node ${nodeId} not found or cannot be cloned`);
    const cloned = node.clone();
    const targetPage = pageId ? resolveTargetPage(pageId) : figma.currentPage;
    const parent = parentId ? figma.getNodeById(parentId) : targetPage;
    if (parent && 'appendChild' in parent) {
        parent.appendChild(cloned);
    }
    if (x !== undefined)
        cloned.x = Number(x);
    if (y !== undefined)
        cloned.y = Number(y);
    return {
        summary: `Cloned node ${nodeId} to ${cloned.id}`,
        changedIds: [cloned.id],
        nodeId: cloned.id,
        rootId: cloned.id,
    };
}
// --- PHASE 2: ANIMATIONS & MEDIA ---
async function handleGetReactions(args) {
    const node = resolveNode(args);
    if (!node || !('reactions' in node))
        throw new Error('Node not found or does not support reactions.');
    return { reactions: safeMixed(node.reactions) };
}
function mapOverlayPosition(pos) {
    if (!pos)
        return 'CENTER';
    const upper = String(pos).toUpperCase();
    if (upper === 'TOP')
        return 'TOP_CENTER';
    if (upper === 'BOTTOM')
        return 'BOTTOM_CENTER';
    return upper;
}
async function handleSetReactions(args) {
    const { nodeId, reactions } = args;
    const node = figma.getNodeById(nodeId);
    if (!node || !('reactions' in node))
        throw new Error('Node not found or cannot have reactions');
    const warnings = [];
    if (!Array.isArray(reactions))
        throw new Error('reactions must be an array');
    const normalized = [];
    for (const r of reactions) {
        if (!r || typeof r !== 'object')
            continue;
        let trigger = r.trigger ? { ...r.trigger } : { type: 'ON_CLICK' };
        if (trigger.type === 'WHILE_HOVERING') {
            trigger = { type: 'ON_HOVER' };
        }
        else if (trigger.type === 'AFTER_TIMEOUT' && trigger.timeout === undefined) {
            trigger.timeout = 0.5;
        }
        else if (trigger.type === 'MOUSE_ENTER' || trigger.type === 'MOUSE_LEAVE') {
            if (trigger.delay === undefined)
                trigger.delay = 0;
            if (trigger.deprecatedVersion === undefined)
                trigger.deprecatedVersion = false;
        }
        else if (trigger.type === 'MOUSE_UP' || trigger.type === 'MOUSE_DOWN') {
            if (trigger.delay === undefined)
                trigger.delay = 0;
        }
        const rawActions = Array.isArray(r.actions) ? r.actions : r.action ? [r.action] : [];
        const actions = [];
        for (const a of rawActions) {
            if (!a || typeof a !== 'object')
                continue;
            if (a.type === 'OPEN_URL' || a.type === 'URL') {
                actions.push({
                    type: 'URL',
                    url: String(a.url || 'https://example.com'),
                    ...(a.openInNewTab !== undefined ? { openInNewTab: Boolean(a.openInNewTab) } : {}),
                });
            }
            else if (a.type === 'BACK' || a.type === 'CLOSE') {
                actions.push({ type: a.type });
            }
            else if (a.type === 'OVERLAY' || a.type === 'SCROLL_TO' || a.type === 'NAVIGATE' || a.type === 'SWAP' || a.type === 'CHANGE_TO') {
                const nav = a.type;
                const actionObj = {
                    type: 'NODE',
                    destinationId: a.destinationId ?? null,
                    navigation: nav,
                    transition: a.transition ?? null,
                };
                if (a.overlayRelativePosition)
                    actionObj.overlayRelativePosition = a.overlayRelativePosition;
                if (a.resetScrollPosition !== undefined)
                    actionObj.resetScrollPosition = Boolean(a.resetScrollPosition);
                actions.push(actionObj);
                if (nav === 'OVERLAY' && a.destinationId) {
                    const dest = figma.getNodeById(a.destinationId);
                    if (dest) {
                        if (a.position || a.overlayPositionType) {
                            try {
                                dest.overlayPositionType = mapOverlayPosition(a.position || a.overlayPositionType);
                            }
                            catch (e) {
                                warnings.push(`overlayPositionType on ${a.destinationId}: ${e.message}`);
                            }
                        }
                        if (a.closeOnClickOutside !== undefined) {
                            try {
                                dest.overlayBackgroundInteraction = a.closeOnClickOutside ? 'CLOSE_ON_CLICK_OUTSIDE' : 'NONE';
                            }
                            catch (e) {
                                warnings.push(`overlayBackgroundInteraction on ${a.destinationId}: ${e.message}`);
                            }
                        }
                        if (a.background !== undefined) {
                            try {
                                if (a.background === 'none' || a.background === null) {
                                    dest.overlayBackground = { type: 'NONE' };
                                }
                                else if (typeof a.background === 'string' || ('r' in (a.background || {}))) {
                                    const rgba = toRGBA(a.background, 0.5);
                                    if (rgba)
                                        dest.overlayBackground = { type: 'SOLID_COLOR', color: rgba };
                                }
                                else {
                                    dest.overlayBackground = a.background;
                                }
                            }
                            catch (e) {
                                warnings.push(`overlayBackground on ${a.destinationId}: ${e.message}`);
                            }
                        }
                    }
                }
            }
            else if (a.type === 'NODE') {
                actions.push({
                    ...a,
                    transition: a.transition !== undefined ? a.transition : null,
                });
            }
            else {
                actions.push(a);
            }
        }
        normalized.push({ trigger, actions });
    }
    if (typeof node.setReactionsAsync === 'function') {
        await node.setReactionsAsync(normalized);
    }
    else {
        node.reactions = normalized;
    }
    return {
        summary: `Set reactions on ${nodeId}`,
        changedIds: [nodeId],
        reactions: safeMixed(node.reactions),
        warnings,
    };
}
async function handleEnsureVariants(args) {
    const { nodeIds, propertyName = 'State', variantNames } = args;
    if (!Array.isArray(nodeIds) || nodeIds.length < 2)
        throw new Error('Need at least 2 node IDs to combine');
    const nodes = nodeIds.map(id => figma.getNodeById(id)).filter(n => n?.type === 'FRAME' || n?.type === 'COMPONENT');
    if (nodes.length < 2)
        throw new Error('Could not find enough valid frames/components to combine');
    const components = nodes.map(n => {
        if (n.type === 'COMPONENT')
            return n;
        const comp = figma.createComponent();
        comp.name = n.name;
        comp.resize(n.width, n.height);
        comp.x = n.x;
        comp.y = n.y;
        if (n.parent)
            n.parent.appendChild(comp);
        comp.appendChild(n);
        n.x = 0;
        n.y = 0;
        return comp;
    });
    const targetParent = findPageOfNode(components[0]) || figma.currentPage;
    const componentSet = figma.combineAsVariants(components, targetParent);
    componentSet.name = components[0].name.split('/')[0] || 'VariantSet';
    if (variantNames && variantNames.length === components.length) {
        for (let i = 0; i < components.length; i++) {
            components[i].name = `${propertyName}=${variantNames[i]}`;
        }
    }
    if (targetParent === figma.currentPage) {
        figma.currentPage.selection = [componentSet];
    }
    return {
        summary: `Created component set ${componentSet.name}`,
        changedIds: [componentSet.id],
        componentSetId: componentSet.id,
        variantIds: components.map(c => c.id),
    };
}
async function handleCreateComponentSet(args) {
    const { componentIds, nodeIds, name } = args || {};
    const ids = Array.isArray(componentIds) ? componentIds : Array.isArray(nodeIds) ? nodeIds : [];
    if (ids.length < 2)
        throw new Error('Need at least 2 componentIds to combine as variants');
    const resolved = ids.map(id => figma.getNodeById(id)).filter(Boolean);
    const components = [];
    for (const n of resolved) {
        if (n.type === 'COMPONENT') {
            components.push(n);
        }
        else if (n.type === 'FRAME') {
            const comp = figma.createComponent();
            comp.name = n.name;
            comp.resize(n.width, n.height);
            comp.x = n.x;
            comp.y = n.y;
            if (n.parent)
                n.parent.appendChild(comp);
            comp.appendChild(n);
            n.x = 0;
            n.y = 0;
            components.push(comp);
        }
    }
    if (components.length < 2) {
        throw new Error('Could not find at least 2 valid COMPONENT (or FRAME) nodes');
    }
    const targetParent = findPageOfNode(components[0]) || figma.currentPage;
    const componentSet = figma.combineAsVariants(components, targetParent);
    if (name) {
        componentSet.name = String(name);
    }
    if (targetParent === figma.currentPage) {
        figma.currentPage.selection = [componentSet];
    }
    return {
        summary: `Combined ${components.length} components into set "${componentSet.name}"`,
        changedIds: [componentSet.id],
        componentSetId: componentSet.id,
        variantIds: components.map(c => c.id),
        name: componentSet.name,
    };
}
async function handleAddComponentProperty(args) {
    const { componentId, name, type, defaultValue } = args || {};
    const node = figma.getNodeById(componentId);
    if (!node || (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET')) {
        throw new Error('Must provide a valid COMPONENT or COMPONENT_SET ID');
    }
    if (!name || !type)
        throw new Error('name and type are required');
    const propertyKey = node.addComponentProperty(String(name), type, defaultValue);
    return {
        summary: `Added component property "${name}" (${type}) to ${node.name}`,
        changedIds: [node.id],
        componentId: node.id,
        propertyKey,
        name: String(name),
        type,
        defaultValue,
    };
}
async function handleEditComponentProperty(args) {
    const { componentId, propertyName, name, defaultValue, preferredValues } = args || {};
    const node = figma.getNodeById(componentId);
    if (!node || (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET')) {
        throw new Error('Must provide a valid COMPONENT or COMPONENT_SET ID');
    }
    const comp = node;
    const defs = comp.componentPropertyDefinitions;
    const resolvedKey = defs[propertyName]
        ? propertyName
        : Object.keys(defs).find(k => k === propertyName || k.startsWith(`${propertyName}#`)) || propertyName;
    const update = {};
    if (name !== undefined)
        update.name = String(name);
    if (defaultValue !== undefined)
        update.defaultValue = defaultValue;
    if (preferredValues !== undefined)
        update.preferredValues = preferredValues;
    const propertyKey = comp.editComponentProperty(resolvedKey, update);
    return {
        summary: `Edited component property "${resolvedKey}" on ${comp.name}`,
        changedIds: [comp.id],
        componentId: comp.id,
        propertyKey,
    };
}
async function handleDeleteComponentProperty(args) {
    const { componentId, propertyName } = args || {};
    const node = figma.getNodeById(componentId);
    if (!node || (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET')) {
        throw new Error('Must provide a valid COMPONENT or COMPONENT_SET ID');
    }
    const comp = node;
    const defs = comp.componentPropertyDefinitions;
    const resolvedKey = defs[propertyName]
        ? propertyName
        : Object.keys(defs).find(k => k === propertyName || k.startsWith(`${propertyName}#`)) || propertyName;
    comp.deleteComponentProperty(resolvedKey);
    return {
        summary: `Deleted component property "${resolvedKey}" from ${comp.name}`,
        changedIds: [comp.id],
        componentId: comp.id,
        deleted: resolvedKey,
    };
}
async function handleLinkComponentProperty(args) {
    const { componentId, nodeId, field, propertyName } = args || {};
    const target = figma.getNodeById(nodeId);
    if (!target || !('componentPropertyReferences' in target)) {
        throw new Error(`Node ${nodeId} not found or does not support componentPropertyReferences`);
    }
    let resolvedKey = String(propertyName);
    if (componentId) {
        const comp = figma.getNodeById(componentId);
        if (comp && (comp.type === 'COMPONENT' || comp.type === 'COMPONENT_SET')) {
            const owner = comp.type === 'COMPONENT' && comp.parent?.type === 'COMPONENT_SET'
                ? comp.parent
                : comp;
            const defs = owner.componentPropertyDefinitions;
            if (!defs[resolvedKey]) {
                const found = Object.keys(defs).find(k => k === resolvedKey || k.startsWith(`${resolvedKey}#`));
                if (found)
                    resolvedKey = found;
            }
        }
    }
    const prev = target.componentPropertyReferences || {};
    target.componentPropertyReferences = {
        ...prev,
        [field]: resolvedKey,
    };
    return {
        summary: `Linked ${field} on ${target.name} to property "${resolvedKey}"`,
        changedIds: [target.id],
        nodeId: target.id,
        field,
        propertyKey: resolvedKey,
    };
}
async function handleSetComponentDescription(args) {
    const { componentId, description, documentationLinks } = args || {};
    const node = figma.getNodeById(componentId);
    if (!node || (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET')) {
        throw new Error('Must provide a valid COMPONENT or COMPONENT_SET ID');
    }
    const comp = node;
    if (description !== undefined)
        comp.description = String(description);
    if (Array.isArray(documentationLinks)) {
        comp.documentationLinks = documentationLinks.map((l) => typeof l === 'string' ? { uri: l } : { uri: String(l.uri) });
    }
    return {
        summary: `Updated description on ${comp.name}`,
        changedIds: [comp.id],
        componentId: comp.id,
        description: comp.description,
        documentationLinks: comp.documentationLinks,
    };
}
async function handleSetInstanceProperties(args) {
    const { instanceId, properties } = args || {};
    const instance = figma.getNodeById(instanceId);
    if (!instance || instance.type !== 'INSTANCE')
        throw new Error('Invalid instanceId');
    if (!properties || typeof properties !== 'object')
        throw new Error('properties object required');
    const existing = instance.componentProperties;
    const resolvedProps = {};
    for (const [k, v] of Object.entries(properties)) {
        const matchedKey = existing[k]
            ? k
            : Object.keys(existing).find(ek => ek === k || ek.startsWith(`${k}#`)) || k;
        resolvedProps[matchedKey] = v;
    }
    instance.setProperties(resolvedProps);
    return {
        summary: `Updated properties on instance ${instance.name}`,
        changedIds: [instanceId],
        instanceId,
        properties: safeMixed(instance.componentProperties),
    };
}
async function handleResetInstanceOverrides(args) {
    const { instanceId } = args || {};
    const instance = figma.getNodeById(instanceId);
    if (!instance || instance.type !== 'INSTANCE')
        throw new Error('Invalid instanceId');
    instance.resetOverrides();
    return {
        summary: `Reset overrides on instance ${instance.name}`,
        changedIds: [instanceId],
        instanceId,
    };
}
async function handleGetMainComponent(args) {
    const { instanceId } = args || {};
    const instance = figma.getNodeById(instanceId);
    if (!instance || instance.type !== 'INSTANCE')
        throw new Error('Invalid instanceId');
    const comp = await instance.getMainComponentAsync();
    return {
        instanceId,
        mainComponent: comp
            ? {
                id: comp.id,
                name: comp.name,
                parentId: comp.parent?.id ?? null,
                pageId: findPageOfNode(comp)?.id ?? null,
            }
            : null,
    };
}
async function exportSingleNode(node, format, scale) {
    const exportSettings = format === 'SVG'
        ? { format: 'SVG' }
        : format === 'PDF'
            ? { format: 'PDF' }
            : { format: format, constraint: { type: 'SCALE', value: scale } };
    const bytes = await node.exportAsync(exportSettings);
    const base64 = figma.base64Encode(bytes);
    let mimeType = 'image/png';
    if (format === 'JPG')
        mimeType = 'image/jpeg';
    if (format === 'SVG')
        mimeType = 'image/svg+xml';
    if (format === 'PDF')
        mimeType = 'application/pdf';
    return {
        nodeId: node.id,
        base64,
        mimeType,
        filename: `${node.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${format.toLowerCase()}`,
    };
}
async function handleExportImage(args) {
    const format = args.format || 'PNG';
    const scale = args.scale || 1;
    if (Array.isArray(args.nodeIds)) {
        const items = [];
        for (const id of args.nodeIds) {
            const n = figma.getNodeById(id);
            if (!n || n.type === 'DOCUMENT' || n.type === 'PAGE')
                continue;
            items.push(await exportSingleNode(n, format, scale));
        }
        return { items };
    }
    const node = resolveNode(args);
    if (!node)
        throw new Error('No node found');
    return exportSingleNode(node, format, scale);
}
async function handleExportPageOverview(args) {
    const { pageId, format = 'PNG', scale = 1 } = args || {};
    const page = pageId ? resolveTargetPage(pageId) : figma.currentPage;
    const topNodes = page.children.filter(n => n.visible);
    if (topNodes.length === 0) {
        throw new Error(`Page "${page.name}" has no visible top-level nodes to export`);
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of topNodes) {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + n.width);
        maxY = Math.max(maxY, n.y + n.height);
    }
    const pad = 40;
    const width = Math.max(100, maxX - minX + pad * 2);
    const height = Math.max(100, maxY - minY + pad * 2);
    const tempFrame = figma.createFrame();
    tempFrame.name = `${page.name} Overview`;
    tempFrame.resize(width, height);
    tempFrame.x = minX - pad;
    tempFrame.y = minY - pad;
    tempFrame.fills = page.backgrounds && page.backgrounds.length > 0 ? [...page.backgrounds] : [{ type: 'SOLID', color: { r: 0.96, g: 0.96, b: 0.96 } }];
    page.appendChild(tempFrame);
    try {
        for (const n of topNodes) {
            const cloned = n.clone();
            tempFrame.appendChild(cloned);
            cloned.x = n.x - minX + pad;
            cloned.y = n.y - minY + pad;
        }
        return await exportSingleNode(tempFrame, format, scale);
    }
    finally {
        tempFrame.remove();
    }
}
async function handleListImages(args) {
    const node = resolveNode(args);
    if (!node)
        throw new Error('No node found');
    const images = [];
    function traverse(n) {
        if ('fills' in n && Array.isArray(n.fills)) {
            for (const fill of n.fills) {
                if (fill.type === 'IMAGE' && fill.imageHash) {
                    images.push({ nodeId: n.id, imageHash: fill.imageHash, visible: fill.visible !== false });
                }
            }
        }
        if ('children' in n) {
            for (const c of n.children)
                traverse(c);
        }
    }
    traverse(node);
    return { images };
}
function buildImagePaint(hash, args) {
    const paint = {
        type: 'IMAGE',
        scaleMode: args.scaleMode || 'FILL',
        imageHash: hash,
    };
    if (args.imageTransform !== undefined)
        paint.imageTransform = args.imageTransform;
    if (args.rotation !== undefined)
        paint.rotation = Number(args.rotation);
    if (args.filters !== undefined)
        paint.filters = args.filters;
    if (args.scalingFactor !== undefined)
        paint.scalingFactor = Number(args.scalingFactor);
    return paint;
}
async function handleUploadImage(args) {
    const { base64 } = args || {};
    if (!base64)
        throw new Error('Must provide filePath, url, or base64');
    const cleanBase64 = String(base64).replace(/^data:image\/\w+;base64,/, '');
    const bytes = figma.base64Decode(cleanBase64);
    const image = figma.createImage(bytes);
    const size = await image.getSizeAsync();
    return {
        imageHash: image.hash,
        width: size.width,
        height: size.height,
    };
}
async function handleSetImageFill(args) {
    const { nodeId, base64, imageHash, replace } = args;
    const node = figma.getNodeById(nodeId);
    if (!node || !('fills' in node))
        throw new Error('Node not found or cannot have fills');
    let hash = imageHash;
    if (base64) {
        const cleanBase64 = base64.replace(/^data:image\/\w+;base64,/, '');
        const bytes = figma.base64Decode(cleanBase64);
        const image = figma.createImage(bytes);
        hash = image.hash;
    }
    if (!hash)
        throw new Error('Must provide base64, filePath, url, or imageHash');
    const paint = buildImagePaint(hash, args);
    const newFills = !replace && Array.isArray(node.fills) ? [...node.fills] : [];
    newFills.push(paint);
    node.fills = newFills;
    return { summary: `Set image fill on ${nodeId}`, changedIds: [nodeId], nodeId, imageHash: hash };
}
async function handleCreateImageNode(args) {
    const { pageId, parentId, base64, imageHash, name = 'Image', width, height, x = 0, y = 0, cornerRadius } = args || {};
    let hash = imageHash;
    let naturalSize = null;
    if (base64) {
        const cleanBase64 = base64.replace(/^data:image\/\w+;base64,/, '');
        const bytes = figma.base64Decode(cleanBase64);
        const image = figma.createImage(bytes);
        hash = image.hash;
        if (width === undefined || height === undefined) {
            naturalSize = await image.getSizeAsync();
        }
    }
    else if (hash && (width === undefined || height === undefined)) {
        const image = figma.getImageByHash(hash);
        if (image)
            naturalSize = await image.getSizeAsync();
    }
    if (!hash)
        throw new Error('Must provide base64, filePath, url, or imageHash');
    const rect = figma.createRectangle();
    rect.name = String(name);
    const w = width !== undefined ? Number(width) : naturalSize?.width || 200;
    const h = height !== undefined ? Number(height) : naturalSize?.height || 200;
    rect.resize(w, h);
    rect.x = Number(x);
    rect.y = Number(y);
    if (cornerRadius !== undefined)
        rect.cornerRadius = Number(cornerRadius);
    rect.fills = [buildImagePaint(hash, args)];
    const targetPage = resolveTargetPage(pageId);
    let parent = parentId ? figma.getNodeById(parentId) : targetPage;
    if (!parent || !('appendChild' in parent))
        parent = targetPage;
    parent.appendChild(rect);
    return {
        summary: `Created image node "${rect.name}"`,
        changedIds: [rect.id],
        rootId: rect.id,
        nodeId: rect.id,
        imageHash: hash,
        width: rect.width,
        height: rect.height,
    };
}
async function handleCreateNodeFromSvg(args) {
    const { svg, parentId, pageId } = args;
    if (!svg)
        throw new Error('No svg string provided');
    const node = figma.createNodeFromSvg(svg);
    const targetPage = resolveTargetPage(pageId);
    let parent = parentId ? figma.getNodeById(parentId) : targetPage;
    if (!parent || !('appendChild' in parent))
        parent = targetPage;
    parent.appendChild(node);
    return { summary: `Created SVG node`, changedIds: [node.id], rootId: node.id };
}
async function handleCreateInstance(args) {
    const { componentId, parentId, pageId, x, y, overrides } = args;
    const comp = figma.getNodeById(componentId);
    if (!comp || comp.type !== 'COMPONENT')
        throw new Error('Must provide a valid COMPONENT ID');
    const instance = comp.createInstance();
    const targetPage = resolveTargetPage(pageId);
    let parent = parentId ? figma.getNodeById(parentId) : targetPage;
    if (!parent || !('appendChild' in parent))
        parent = targetPage;
    parent.appendChild(instance);
    if (x !== undefined)
        instance.x = Number(x);
    if (y !== undefined)
        instance.y = Number(y);
    const warnings = [];
    if (overrides && typeof overrides === 'object') {
        for (const [nodeName, ov] of Object.entries(overrides)) {
            if (!ov || typeof ov !== 'object')
                continue;
            const targets = [];
            if (instance.name === nodeName || nodeName === '.')
                targets.push(instance);
            targets.push(...instance.findAll(n => n.name === nodeName));
            if (targets.length === 0) {
                warnings.push(`Override target "${nodeName}" not found in instance`);
                continue;
            }
            for (const target of targets) {
                try {
                    if (ov.visible !== undefined) {
                        target.visible = Boolean(ov.visible);
                    }
                    if (target.type === 'TEXT' && ov.characters !== undefined) {
                        await loadExistingTextFonts(target);
                        target.characters = String(ov.characters);
                    }
                    const rawFills = ov.fills !== undefined ? ov.fills : ov.fill;
                    if (rawFills !== undefined && 'fills' in target) {
                        if (target.type === 'TEXT')
                            await loadExistingTextFonts(target);
                        const paints = parsePaints(rawFills, warnings);
                        if (paints !== null)
                            target.fills = paints;
                    }
                }
                catch (e) {
                    warnings.push(`Override error on "${nodeName}": ${e.message}`);
                }
            }
        }
    }
    return {
        summary: `Created instance of ${comp.name}`,
        changedIds: [instance.id],
        rootId: instance.id,
        warnings,
    };
}
async function handleSetPrototypeStart(args) {
    const { frameId, nodeId, name = 'Flow 1', description, flows } = args;
    if (Array.isArray(flows)) {
        if (flows.length === 0)
            throw new Error('flows array cannot be empty');
        const firstNode = figma.getNodeById(flows[0].frameId || flows[0].nodeId);
        const page = findPageOfNode(firstNode) || figma.currentPage;
        let updated = [...page.flowStartingPoints];
        const changedIds = [];
        for (const f of flows) {
            const tid = f.frameId || f.nodeId;
            const n = figma.getNodeById(tid);
            if (!n || n.type !== 'FRAME')
                throw new Error(`Invalid FRAME ID in flows: ${tid}`);
            updated = updated.filter(p => p.nodeId !== tid);
            updated.push({ nodeId: tid, name: String(f.name || 'Flow') });
            if (f.description !== undefined) {
                n.setPluginData('flowDescription', String(f.description));
            }
            changedIds.push(tid);
        }
        page.flowStartingPoints = updated;
        return {
            summary: `Set ${flows.length} prototype flow starting point(s)`,
            changedIds,
            flowStartingPoints: page.flowStartingPoints,
        };
    }
    const targetId = frameId || nodeId;
    const node = figma.getNodeById(targetId);
    if (!node || node.type !== 'FRAME')
        throw new Error('Must provide a valid FRAME ID for starting point');
    const page = findPageOfNode(node) || figma.currentPage;
    const existing = page.flowStartingPoints.filter(f => f.nodeId !== targetId);
    page.flowStartingPoints = [...existing, { nodeId: targetId, name }];
    if (description !== undefined) {
        node.setPluginData('flowDescription', String(description));
    }
    return {
        summary: `Set prototype start on ${node.name}`,
        changedIds: [targetId],
        flowStartingPoints: page.flowStartingPoints,
    };
}
async function handleFindNodes(args) {
    const { query, types, pageId, allPages, selectionOnly, limit = 50 } = args;
    let root = figma.currentPage;
    if (selectionOnly) {
        if (figma.currentPage.selection.length === 0)
            return { nodes: [] };
        root = figma.currentPage.selection[0];
    }
    else if (pageId) {
        root = figma.getNodeById(pageId);
        if (!root || root.type !== 'PAGE')
            throw new Error('Invalid pageId');
    }
    else if (allPages) {
        root = figma.root;
    }
    const queryLower = query ? query.toLowerCase() : null;
    const typesSet = types ? new Set(types) : null;
    const found = root.findAll((n) => {
        if (queryLower && !n.name.toLowerCase().includes(queryLower))
            return false;
        if (typesSet && !typesSet.has(n.type))
            return false;
        return true;
    });
    const sliced = found.slice(0, limit);
    const nodes = sliced.map((n) => ({
        id: n.id,
        name: n.name,
        type: n.type,
        parentId: n.parent ? n.parent.id : null,
    }));
    return { summary: `Found ${nodes.length} nodes`, changedIds: [], nodes };
}
async function handleSelectNodes(args) {
    const { nodeIds } = args;
    if (!nodeIds || nodeIds.length === 0)
        throw new Error('nodeIds array required');
    const nodes = nodeIds.map((id) => figma.getNodeById(id)).filter((n) => n);
    if (nodes.length > 0) {
        const targetPage = findPageOfNode(nodes[0]);
        if (targetPage && targetPage !== figma.currentPage) {
            await switchCurrentPage(targetPage);
        }
    }
    figma.currentPage.selection = nodes;
    figma.viewport.scrollAndZoomIntoView(nodes);
    return { summary: `Selected and zoomed to ${nodes.length} nodes`, changedIds: nodes.map(n => n.id) };
}
// --- VARIABLES & STYLES ---
async function resolveVariableModeValue(resolvedType, rawValue) {
    if (rawValue && typeof rawValue === 'object' && 'alias' in rawValue) {
        const target = figma.variables.getVariableById(String(rawValue.alias));
        if (!target)
            throw new Error(`Alias target variable not found: ${rawValue.alias}`);
        return figma.variables.createVariableAlias(target);
    }
    if (rawValue && typeof rawValue === 'object' && rawValue.type === 'VARIABLE_ALIAS' && rawValue.id) {
        const target = figma.variables.getVariableById(String(rawValue.id));
        if (!target)
            throw new Error(`Alias target variable not found: ${rawValue.id}`);
        return figma.variables.createVariableAlias(target);
    }
    if (resolvedType === 'COLOR') {
        const rgba = toRGBA(rawValue, 1);
        if (!rgba)
            throw new Error(`Invalid color value: ${JSON.stringify(rawValue)}`);
        return rgba;
    }
    if (resolvedType === 'FLOAT')
        return Number(rawValue);
    if (resolvedType === 'STRING')
        return String(rawValue);
    if (resolvedType === 'BOOLEAN')
        return Boolean(rawValue);
    return rawValue;
}
async function handleCreateVariableCollection(args) {
    const { name, modes } = args;
    const collection = figma.variables.createVariableCollection(name);
    if (modes && modes.length > 0) {
        collection.renameMode(collection.modes[0].modeId, modes[0]);
        for (let i = 1; i < modes.length; i++) {
            collection.addMode(modes[i]);
        }
    }
    return { summary: `Created variable collection ${name}`, changedIds: [], collectionId: collection.id, modes: collection.modes };
}
async function handleDeleteVariableCollection(args) {
    const { collectionId } = args || {};
    const col = figma.variables.getVariableCollectionById(collectionId);
    if (!col)
        throw new NotFoundError(`Not found: ${collectionId}`);
    col.remove();
    return { summary: `Deleted variable collection ${collectionId}`, collectionId, status: 'deleted' };
}
async function handleAddVariableMode(args) {
    const { collectionId, name } = args || {};
    const col = figma.variables.getVariableCollectionById(collectionId);
    if (!col)
        throw new NotFoundError(`Not found: ${collectionId}`);
    try {
        const modeId = col.addMode(String(name));
        return {
            summary: `Added mode "${name}" to collection ${col.name}`,
            collectionId,
            modeId,
            name: String(name),
            modes: col.modes,
        };
    }
    catch (err) {
        throw wrapPlanLimitError(err);
    }
}
async function handleRenameVariableMode(args) {
    const { collectionId, modeId, mode, oldName, name } = args || {};
    const col = figma.variables.getVariableCollectionById(collectionId);
    if (!col)
        throw new Error(`Invalid collectionId: ${collectionId}`);
    const key = modeId || mode || oldName;
    const found = col.modes.find(m => m.modeId === key || m.name === key);
    if (!found)
        throw new Error(`Mode "${key}" not found in collection ${col.name}`);
    col.renameMode(found.modeId, String(name));
    return {
        summary: `Renamed mode "${found.name}" to "${name}"`,
        collectionId,
        modeId: found.modeId,
        name: String(name),
        modes: col.modes,
    };
}
async function handleCreateVariable(args) {
    const { collectionId, name, resolvedType, valuesByMode } = args;
    const collection = figma.variables.getVariableCollectionById(collectionId);
    if (!collection)
        throw new Error('Invalid collectionId');
    const variable = figma.variables.createVariable(name, collectionId, resolvedType);
    if (valuesByMode) {
        for (const [modeKey, rawValue] of Object.entries(valuesByMode)) {
            const mode = collection.modes.find(m => m.name === modeKey || m.modeId === modeKey);
            if (!mode)
                continue;
            const val = await resolveVariableModeValue(resolvedType, rawValue);
            variable.setValueForMode(mode.modeId, val);
        }
    }
    return { summary: `Created variable ${name}`, changedIds: [], variableId: variable.id };
}
async function handleDeleteVariable(args) {
    const { variableId } = args || {};
    const variable = figma.variables.getVariableById(variableId);
    if (!variable)
        throw new NotFoundError(`Not found: ${variableId}`);
    variable.remove();
    return { summary: `Deleted variable ${variableId}`, variableId, status: 'deleted' };
}
async function handleRenameVariable(args) {
    const { variableId, name } = args || {};
    const variable = figma.variables.getVariableById(variableId);
    if (!variable)
        throw new Error(`Invalid variableId: ${variableId}`);
    variable.name = String(name);
    return { summary: `Renamed variable to "${variable.name}"`, variableId, name: variable.name };
}
async function handleSetVariableValue(args) {
    const { variableId, mode, value } = args || {};
    const variable = figma.variables.getVariableById(variableId);
    if (!variable)
        throw new Error(`Invalid variableId: ${variableId}`);
    const collection = figma.variables.getVariableCollectionById(variable.variableCollectionId);
    if (!collection)
        throw new Error('Variable collection not found');
    const modeObj = collection.modes.find(m => m.name === mode || m.modeId === mode);
    if (!modeObj)
        throw new Error(`Mode "${mode}" not found in collection ${collection.name}`);
    const val = await resolveVariableModeValue(variable.resolvedType, value);
    variable.setValueForMode(modeObj.modeId, val);
    return {
        summary: `Set variable ${variable.name} for mode ${modeObj.name}`,
        variableId,
        modeId: modeObj.modeId,
        modeName: modeObj.name,
    };
}
async function handleSetExplicitMode(args) {
    const { nodeId, collectionId, mode } = args || {};
    const node = figma.getNodeById(nodeId);
    if (!node || !('setExplicitVariableModeForCollection' in node)) {
        throw new Error(`Node ${nodeId} not found or does not support explicit variable modes`);
    }
    const collection = figma.variables.getVariableCollectionById(collectionId);
    if (!collection)
        throw new Error(`Invalid collectionId: ${collectionId}`);
    const modeObj = collection.modes.find(m => m.name === mode || m.modeId === mode);
    if (!modeObj)
        throw new Error(`Mode "${mode}" not found in collection ${collection.name}`);
    node.setExplicitVariableModeForCollection(collection, modeObj.modeId);
    return {
        summary: `Set explicit mode "${modeObj.name}" for ${collection.name} on ${node.name}`,
        changedIds: [nodeId],
        nodeId,
        collectionId,
        modeId: modeObj.modeId,
        modeName: modeObj.name,
    };
}
async function handleSetVariableScopes(args) {
    const { variableId, scopes } = args || {};
    const variable = figma.variables.getVariableById(variableId);
    if (!variable)
        throw new Error(`Invalid variableId: ${variableId}`);
    if (!Array.isArray(scopes))
        throw new Error('scopes must be an array');
    variable.scopes = scopes;
    return {
        summary: `Set scopes on variable ${variable.name}`,
        changedIds: [],
        variableId: variable.id,
        scopes: variable.scopes,
    };
}
async function handleSetVariableCodeSyntax(args) {
    const { variableId, platform, value } = args || {};
    const variable = figma.variables.getVariableById(variableId);
    if (!variable)
        throw new Error(`Invalid variableId: ${variableId}`);
    const upper = String(platform || 'WEB').toUpperCase();
    const normalizedPlatform = upper === 'IOS' ? 'iOS' : upper === 'ANDROID' ? 'ANDROID' : 'WEB';
    variable.setVariableCodeSyntax(normalizedPlatform, String(value));
    return {
        summary: `Set ${normalizedPlatform} code syntax on ${variable.name}`,
        variableId: variable.id,
        platform: normalizedPlatform,
        value: String(value),
        codeSyntax: variable.codeSyntax,
    };
}
async function handleBindVariable(args) {
    const { nodeId, field, variableId } = args;
    const node = figma.getNodeById(nodeId);
    if (!node)
        throw new Error('Invalid nodeId');
    const variable = figma.variables.getVariableById(variableId);
    if (!variable)
        throw new Error('Invalid variableId');
    const actualField = field === 'gap' ? 'itemSpacing' : field;
    if (actualField === 'fills' || actualField === 'strokes') {
        const paints = node[actualField];
        if (paints && paints.length > 0) {
            const newPaints = [...paints];
            newPaints[0] = figma.variables.setBoundVariableForPaint({ ...newPaints[0] }, 'color', variable);
            node[actualField] = newPaints;
        }
        else {
            const basePaint = { type: 'SOLID', color: { r: 0, g: 0, b: 0 } };
            node[actualField] = [figma.variables.setBoundVariableForPaint(basePaint, 'color', variable)];
        }
    }
    else if (actualField === 'padding') {
        for (const side of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft']) {
            node.setBoundVariable(side, variable);
        }
    }
    else {
        if (node.type === 'TEXT' &&
            (actualField === 'fontSize' ||
                actualField === 'lineHeight' ||
                actualField === 'letterSpacing' ||
                actualField === 'fontFamily' ||
                actualField === 'fontStyle' ||
                actualField === 'fontWeight' ||
                actualField === 'paragraphSpacing' ||
                actualField === 'paragraphIndent')) {
            await loadExistingTextFonts(node);
        }
        node.setBoundVariable(actualField, variable);
    }
    return { summary: `Bound variable ${variable.name} to ${actualField}`, changedIds: [nodeId] };
}
async function handleCreatePaintStyle(args) {
    const { name, paints, fill, fills } = args || {};
    if (!name)
        throw new Error('name is required');
    const style = figma.createPaintStyle();
    style.name = String(name);
    const warnings = [];
    const raw = paints !== undefined ? paints : fills !== undefined ? fills : fill;
    style.paints = parsePaints(raw ?? '#000000', warnings) || [];
    return {
        summary: `Created paint style "${style.name}"`,
        changedIds: [],
        styleId: style.id,
        id: style.id,
        name: style.name,
        warnings,
    };
}
async function handleCreateGridStyle(args) {
    const { name, layoutGrids } = args || {};
    if (!name)
        throw new Error('name is required');
    const style = figma.createGridStyle();
    style.name = String(name);
    const warnings = [];
    style.layoutGrids = parseLayoutGrids(layoutGrids || [], warnings);
    return {
        summary: `Created grid style "${style.name}"`,
        changedIds: [],
        styleId: style.id,
        id: style.id,
        name: style.name,
        warnings,
    };
}
async function handleCreateTextStyle(args) {
    const { name, fontName, fontSize, lineHeight, letterSpacing, paragraphSpacing, textCase, textDecoration } = args || {};
    if (!name)
        throw new Error('name is required');
    const style = figma.createTextStyle();
    style.name = String(name);
    const family = fontName?.family || 'Inter';
    const fontStyle = fontName?.style || 'Regular';
    const loaded = await loadFontWithFallback(family, fontStyle);
    style.fontName = loaded.fontName;
    if (fontSize !== undefined)
        style.fontSize = Number(fontSize);
    if (lineHeight !== undefined) {
        const lh = parseLineHeight(lineHeight);
        if (lh)
            style.lineHeight = lh;
    }
    if (letterSpacing !== undefined) {
        const ls = parseLetterSpacing(letterSpacing);
        if (ls)
            style.letterSpacing = ls;
    }
    if (paragraphSpacing !== undefined)
        style.paragraphSpacing = Number(paragraphSpacing);
    if (textCase !== undefined)
        style.textCase = textCase;
    if (textDecoration !== undefined)
        style.textDecoration = textDecoration;
    return {
        summary: `Created text style "${style.name}"`,
        changedIds: [],
        styleId: style.id,
        id: style.id,
        name: style.name,
    };
}
async function handleUpdateTextStyle(args) {
    const { styleId, name, fontName, fontSize, lineHeight, letterSpacing, paragraphSpacing, textCase, textDecoration } = args || {};
    const style = (await getStyleByIdSafe(styleId));
    if (!style || style.type !== 'TEXT')
        throw new Error(`Invalid TEXT styleId: ${styleId}`);
    await figma.loadFontAsync(style.fontName);
    if (name !== undefined)
        style.name = String(name);
    if (fontName !== undefined) {
        const loaded = await loadFontWithFallback(fontName.family || 'Inter', fontName.style || 'Regular');
        style.fontName = loaded.fontName;
    }
    if (fontSize !== undefined)
        style.fontSize = Number(fontSize);
    if (lineHeight !== undefined) {
        const lh = parseLineHeight(lineHeight);
        if (lh)
            style.lineHeight = lh;
    }
    if (letterSpacing !== undefined) {
        const ls = parseLetterSpacing(letterSpacing);
        if (ls)
            style.letterSpacing = ls;
    }
    if (paragraphSpacing !== undefined)
        style.paragraphSpacing = Number(paragraphSpacing);
    if (textCase !== undefined)
        style.textCase = textCase;
    if (textDecoration !== undefined)
        style.textDecoration = textDecoration;
    return {
        summary: `Updated text style "${style.name}"`,
        styleId: style.id,
        id: style.id,
        name: style.name,
    };
}
async function handleCreateEffectStyle(args) {
    const { name, effects } = args || {};
    if (!name)
        throw new Error('name is required');
    const style = figma.createEffectStyle();
    style.name = String(name);
    const warnings = [];
    style.effects = parseEffects(effects || [], warnings);
    return {
        summary: `Created effect style "${style.name}"`,
        changedIds: [],
        styleId: style.id,
        id: style.id,
        name: style.name,
        warnings,
    };
}
async function handleUpdateEffectStyle(args) {
    const { styleId, name, effects } = args || {};
    const style = (await getStyleByIdSafe(styleId));
    if (!style || style.type !== 'EFFECT')
        throw new Error(`Invalid EFFECT styleId: ${styleId}`);
    const warnings = [];
    if (name !== undefined)
        style.name = String(name);
    if (effects !== undefined)
        style.effects = parseEffects(effects, warnings);
    return {
        summary: `Updated effect style "${style.name}"`,
        styleId: style.id,
        id: style.id,
        name: style.name,
        warnings,
    };
}
async function handleRenameStyle(args) {
    const { styleId, name } = args || {};
    const style = await getStyleByIdSafe(styleId);
    if (!style)
        throw new Error(`Invalid styleId: ${styleId}`);
    style.name = String(name);
    return { summary: `Renamed style to "${style.name}"`, styleId: style.id, name: style.name };
}
async function handleDeleteStyle(args) {
    const { styleId } = args || {};
    const style = await getStyleByIdSafe(styleId);
    if (!style)
        throw new NotFoundError(`Not found: ${styleId}`);
    style.remove();
    return { summary: `Deleted style ${styleId}`, styleId, status: 'deleted' };
}
async function handleCreateComponent(args) {
    const { nodeId } = args;
    let target;
    if (nodeId) {
        target = figma.getNodeById(nodeId);
    }
    else {
        target = figma.currentPage.selection[0];
    }
    if (!target)
        throw new Error('No node to componentize');
    const comp = figma.createComponent();
    comp.name = target.name;
    comp.resize(target.width, target.height);
    comp.x = target.x;
    comp.y = target.y;
    if (target.parent)
        target.parent.appendChild(comp);
    comp.appendChild(target);
    target.x = 0;
    target.y = 0;
    return { summary: `Created component ${comp.name}`, changedIds: [comp.id], componentId: comp.id };
}
async function handleSwapInstance(args) {
    const { instanceId, componentId } = args;
    const instance = figma.getNodeById(instanceId);
    const comp = figma.getNodeById(componentId);
    if (!instance || instance.type !== 'INSTANCE')
        throw new Error('Invalid instanceId');
    if (!comp || comp.type !== 'COMPONENT')
        throw new Error('Invalid componentId');
    await instance.swapComponent(comp);
    return { summary: `Swapped instance to ${comp.name}`, changedIds: [instanceId] };
}
async function handleDetachInstance(args) {
    const { instanceId } = args;
    const instance = figma.getNodeById(instanceId);
    if (!instance || instance.type !== 'INSTANCE')
        throw new Error('Invalid instanceId');
    const frame = instance.detachInstance();
    return { summary: `Detached instance`, changedIds: [frame.id], frameId: frame.id };
}
async function handleSetAutoLayout(args) {
    const { nodeId, layoutMode, itemSpacing, counterAxisSpacing, layoutWrap, padding, primaryAxisAlignItems, counterAxisAlignItems, layoutSizingHorizontal, layoutSizingVertical, } = args;
    const node = figma.getNodeById(nodeId);
    if (!node || !('layoutMode' in node))
        throw new Error('Node does not support layoutMode');
    node.layoutMode = layoutMode;
    if (layoutWrap !== undefined)
        node.layoutWrap = layoutWrap;
    if (itemSpacing !== undefined)
        node.itemSpacing = Number(itemSpacing);
    if (counterAxisSpacing !== undefined)
        node.counterAxisSpacing = Number(counterAxisSpacing);
    if (padding !== undefined) {
        if (typeof padding === 'number') {
            node.paddingLeft = padding;
            node.paddingRight = padding;
            node.paddingTop = padding;
            node.paddingBottom = padding;
        }
        else if (typeof padding === 'object' && padding !== null) {
            if (padding.top !== undefined)
                node.paddingTop = Number(padding.top);
            if (padding.right !== undefined)
                node.paddingRight = Number(padding.right);
            if (padding.bottom !== undefined)
                node.paddingBottom = Number(padding.bottom);
            if (padding.left !== undefined)
                node.paddingLeft = Number(padding.left);
        }
    }
    if (primaryAxisAlignItems)
        node.primaryAxisAlignItems = primaryAxisAlignItems;
    if (counterAxisAlignItems)
        node.counterAxisAlignItems = counterAxisAlignItems;
    if (layoutSizingHorizontal)
        node.layoutSizingHorizontal = layoutSizingHorizontal;
    if (layoutSizingVertical)
        node.layoutSizingVertical = layoutSizingVertical;
    return { summary: `Updated auto-layout for ${node.name}`, changedIds: [nodeId] };
}
async function handleWrapInAutoLayout(args) {
    const { nodeIds, layoutMode = 'HORIZONTAL' } = args;
    const nodes = nodeIds.map((id) => figma.getNodeById(id)).filter((n) => n);
    if (nodes.length === 0)
        throw new Error('No valid nodes provided');
    const frame = figma.createFrame();
    const parent = nodes[0].parent || figma.currentPage;
    parent.appendChild(frame);
    frame.layoutMode = layoutMode;
    frame.name = 'Auto Layout Frame';
    for (const n of nodes) {
        frame.appendChild(n);
    }
    return { summary: `Wrapped ${nodes.length} nodes in auto-layout`, changedIds: [frame.id], frameId: frame.id };
}
// --- DEV HANDOFF ---
async function handleAddAnnotation(args) {
    const { nodeId, label, labelMarkdown, properties, categoryId } = args || {};
    const node = figma.getNodeById(nodeId);
    if (!node)
        throw new NotFoundError(`Not found: ${nodeId}`);
    if (!('annotations' in node)) {
        throw new Error(`Node ${nodeId} does not support annotations`);
    }
    const annotation = {};
    if (label !== undefined)
        annotation.label = String(label);
    if (labelMarkdown !== undefined)
        annotation.labelMarkdown = String(labelMarkdown);
    if (categoryId !== undefined)
        annotation.categoryId = String(categoryId);
    if (Array.isArray(properties)) {
        annotation.properties = properties.map((p) => (typeof p === 'string' ? { type: p } : p));
    }
    try {
        node.annotations = [...(node.annotations || []), annotation];
    }
    catch (err) {
        throw wrapPlanLimitError(err);
    }
    return {
        summary: `Added annotation on ${node.name}`,
        changedIds: [nodeId],
        nodeId,
        annotations: safeMixed(node.annotations),
    };
}
async function handleSetDevStatus(args) {
    const { nodeId, status, description } = args || {};
    const node = figma.getNodeById(nodeId);
    if (!node)
        throw new NotFoundError(`Not found: ${nodeId}`);
    if (!('devStatus' in node)) {
        throw new Error(`Node ${nodeId} does not support devStatus`);
    }
    try {
        if (!status || status === 'NONE') {
            node.devStatus = null;
        }
        else {
            node.devStatus = {
                type: status,
                ...(description !== undefined ? { description: String(description) } : {}),
            };
        }
    }
    catch (err) {
        throw wrapPlanLimitError(err);
    }
    return {
        summary: `Set devStatus on ${node.name}`,
        changedIds: [nodeId],
        nodeId,
        devStatus: safeMixed(node.devStatus),
    };
}
async function handleSetPluginData(args) {
    const { nodeId, key, value } = args || {};
    const node = figma.getNodeById(nodeId);
    if (!node)
        throw new Error(`Invalid nodeId: ${nodeId}`);
    if (!key)
        throw new Error('key is required');
    node.setPluginData(String(key), value === null || value === undefined ? '' : String(value));
    return {
        summary: `Set pluginData "${key}" on ${node.name}`,
        changedIds: [nodeId],
        nodeId,
        key: String(key),
        value: node.getPluginData(String(key)),
    };
}
async function handleGetPluginData(args) {
    const { nodeId, key } = args || {};
    const node = figma.getNodeById(nodeId);
    if (!node)
        throw new Error(`Invalid nodeId: ${nodeId}`);
    if (key !== undefined) {
        return { nodeId, key: String(key), value: node.getPluginData(String(key)) };
    }
    const keys = node.getPluginDataKeys();
    const data = {};
    for (const k of keys) {
        data[k] = node.getPluginData(k);
    }
    return { nodeId, data };
}
async function handleExportCss(args) {
    const node = resolveNode(args);
    if (!node || !('getCSSAsync' in node)) {
        throw new Error('Node not found or does not support getCSSAsync');
    }
    const css = await node.getCSSAsync();
    return { nodeId: node.id, name: node.name, css };
}
// --- QA: LINT & CONTRAST CHECK ---
async function handleLint(args) {
    const { pageId, nodeId } = args || {};
    const root = nodeId
        ? figma.getNodeById(nodeId)
        : pageId
            ? resolveTargetPage(pageId)
            : figma.currentPage;
    if (!root)
        throw new Error('Target node or page not found');
    const issues = [];
    function visit(n) {
        if (n.type !== 'PAGE' && n.type !== 'DOCUMENT') {
            const sn = n;
            if (sn.visible === false) {
                issues.push({ rule: 'hidden_node', nodeId: sn.id, name: sn.name, type: sn.type });
            }
            if ((sn.type === 'FRAME' || sn.type === 'GROUP') && 'children' in sn && sn.children.length === 0) {
                const hasPaint = ('fills' in sn && Array.isArray(sn.fills) && sn.fills.length > 0) ||
                    ('strokes' in sn && Array.isArray(sn.strokes) && sn.strokes.length > 0);
                if (!hasPaint) {
                    issues.push({ rule: 'empty_container', nodeId: sn.id, name: sn.name, type: sn.type });
                }
            }
            if ('layoutMode' in sn) {
                const frame = sn;
                if (frame.layoutMode === 'NONE' && frame.children.length >= 2) {
                    issues.push({ rule: 'missing_auto_layout', nodeId: frame.id, name: frame.name, childCount: frame.children.length });
                }
                if (frame.layoutMode !== 'NONE') {
                    const spacingFields = [
                        ['itemSpacing', frame.itemSpacing],
                        ['paddingTop', frame.paddingTop],
                        ['paddingRight', frame.paddingRight],
                        ['paddingBottom', frame.paddingBottom],
                        ['paddingLeft', frame.paddingLeft],
                    ];
                    const off8pt = spacingFields.filter(([, v]) => v > 0 && v % 8 !== 0);
                    if (off8pt.length > 0) {
                        issues.push({
                            rule: 'off_8pt_grid',
                            nodeId: frame.id,
                            name: frame.name,
                            values: Object.fromEntries(off8pt),
                        });
                    }
                }
            }
            if ('fills' in sn && Array.isArray(sn.fills)) {
                const hasFillStyle = 'fillStyleId' in sn && Boolean(sn.fillStyleId);
                const visibleSolid = sn.fills.filter((p) => p.visible !== false && p.type === 'SOLID');
                if (!hasFillStyle && visibleSolid.some((p) => !p.boundVariables?.color)) {
                    issues.push({ rule: 'fill_unbound', nodeId: sn.id, name: sn.name, type: sn.type });
                }
            }
            if (sn.type === 'TEXT') {
                const t = sn;
                if (!t.textStyleId) {
                    issues.push({ rule: 'text_no_style', nodeId: t.id, name: t.name });
                }
                if (t.hasMissingFont) {
                    issues.push({ rule: 'missing_font', nodeId: t.id, name: t.name });
                }
                if (t.textTruncation === 'ENDING' || (t.textAutoResize === 'NONE' && t.characters.length > 0)) {
                    issues.push({
                        rule: 'potential_text_overflow',
                        nodeId: t.id,
                        name: t.name,
                        textTruncation: t.textTruncation,
                        textAutoResize: t.textAutoResize,
                    });
                }
            }
        }
        if ('children' in n) {
            for (const c of n.children)
                visit(c);
        }
    }
    visit(root);
    const byRule = {};
    for (const issue of issues) {
        byRule[issue.rule] = (byRule[issue.rule] || 0) + 1;
    }
    return { issueCount: issues.length, byRule, issues };
}
function relativeLuminance(rgb) {
    const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}
function contrastRatio(c1, c2) {
    const l1 = relativeLuminance(c1);
    const l2 = relativeLuminance(c2);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}
function rgbToHex(rgb) {
    const h = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0');
    return `#${h(rgb.r)}${h(rgb.g)}${h(rgb.b)}`.toUpperCase();
}
function extractFirstSolidColor(paints) {
    if (!Array.isArray(paints))
        return null;
    for (const p of paints) {
        if (!p || p.visible === false)
            continue;
        if (p.type === 'SOLID' && p.color) {
            return { r: p.color.r, g: p.color.g, b: p.color.b, a: p.opacity ?? 1 };
        }
        if (p.gradientStops && p.gradientStops.length > 0) {
            const c = p.gradientStops[0].color;
            return { r: c.r, g: c.g, b: c.b, a: c.a ?? 1 };
        }
    }
    return null;
}
function findBackgroundBehind(node) {
    const layers = [];
    let cur = node.parent;
    while (cur) {
        if ('fills' in cur) {
            const c = extractFirstSolidColor(cur.fills);
            if (c)
                layers.push(c);
        }
        else if (cur.type === 'PAGE') {
            const c = extractFirstSolidColor(cur.backgrounds);
            if (c)
                layers.push(c);
        }
        cur = cur.parent;
    }
    let bg = { r: 1, g: 1, b: 1 };
    for (let i = layers.length - 1; i >= 0; i--) {
        const l = layers[i];
        const a = l.a ?? 1;
        bg = {
            r: l.r * a + bg.r * (1 - a),
            g: l.g * a + bg.g * (1 - a),
            b: l.b * a + bg.b * (1 - a),
        };
    }
    return bg;
}
async function handleContrastCheck(args) {
    const { nodeId, pageId } = args || {};
    const root = nodeId
        ? figma.getNodeById(nodeId)
        : pageId
            ? resolveTargetPage(pageId)
            : figma.currentPage;
    if (!root)
        throw new Error('Target node or page not found');
    const results = [];
    function visit(n) {
        if (n.type === 'TEXT' && n.visible) {
            const t = n;
            let fillsToCheck = t.fills;
            if (fillsToCheck === figma.mixed && t.characters.length > 0) {
                fillsToCheck = t.getRangeFills(0, 1);
            }
            const fgRaw = extractFirstSolidColor(fillsToCheck);
            if (fgRaw) {
                const bg = findBackgroundBehind(t);
                const fg = {
                    r: fgRaw.r * fgRaw.a + bg.r * (1 - fgRaw.a),
                    g: fgRaw.g * fgRaw.a + bg.g * (1 - fgRaw.a),
                    b: fgRaw.b * fgRaw.a + bg.b * (1 - fgRaw.a),
                };
                const ratio = Number(contrastRatio(fg, bg).toFixed(2));
                const fontSize = typeof t.fontSize === 'number' ? t.fontSize : 14;
                const isLarge = fontSize >= 18;
                results.push({
                    nodeId: t.id,
                    name: t.name,
                    characters: t.characters.slice(0, 60),
                    fontSize,
                    foreground: rgbToHex(fg),
                    background: rgbToHex(bg),
                    ratio,
                    passAA: isLarge ? ratio >= 3 : ratio >= 4.5,
                    passAALarge: ratio >= 3,
                    passAAA: isLarge ? ratio >= 4.5 : ratio >= 7,
                });
            }
        }
        if ('children' in n) {
            for (const c of n.children)
                visit(c);
        }
    }
    visit(root);
    return {
        checkedCount: results.length,
        allPassAA: results.every(r => r.passAA),
        results,
    };
}
