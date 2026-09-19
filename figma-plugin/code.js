"use strict";
/// <reference types="@figma/plugin-typings" />
figma.showUI(__html__, { width: 320, height: 240 });
figma.ui.onmessage = async (msg) => {
    if (msg.type === 'execute_mcp_tool') {
        const { messageId, toolName, args } = msg.data;
        try {
            let result;
            switch (toolName) {
                case 'list_pages':
                    result = await handleListPages();
                    break;
                case 'get_node':
                case 'get_design_context':
                    result = await handleGetNode(args);
                    break;
                case 'get_variable_defs':
                    result = await handleGetVariableDefs();
                    break;
                case 'get_screenshot':
                    result = await handleGetScreenshot(args);
                    break;
                case 'create_nodes':
                    result = await handleCreateNodes(args);
                    break;
                case 'update_nodes':
                    result = await handleUpdateNodes(args);
                    break;
                case 'delete_nodes':
                    result = await handleDeleteNodes(args);
                    break;
                case 'duplicate_nodes':
                    result = await handleDuplicateNodes(args);
                    break;
                case 'get_reactions':
                    result = await handleGetReactions(args);
                    break;
                case 'set_reactions':
                    result = await handleSetReactions(args);
                    break;
                case 'ensure_variants':
                    result = await handleEnsureVariants(args);
                    break;
                case 'export_image':
                    result = await handleExportImage(args);
                    break;
                case 'list_images':
                    result = await handleListImages(args);
                    break;
                case 'set_image_fill':
                    result = await handleSetImageFill(args);
                    break;
                case 'create_node_from_svg':
                    result = await handleCreateNodeFromSvg(args);
                    break;
                case 'create_instance':
                    result = await handleCreateInstance(args);
                    break;
                case 'set_prototype_start':
                case 'set_flow_starting_point':
                    result = await handleSetPrototypeStart(args);
                    break;
                case 'find_nodes':
                    result = await handleFindNodes(args);
                    break;
                case 'select_nodes':
                case 'zoom_to_nodes':
                    result = await handleSelectNodes(args);
                    break;
                case 'create_variable_collection':
                    result = await handleCreateVariableCollection(args);
                    break;
                case 'create_variable':
                    result = await handleCreateVariable(args);
                    break;
                case 'bind_variable':
                    result = await handleBindVariable(args);
                    break;
                case 'create_component':
                    result = await handleCreateComponent(args);
                    break;
                case 'swap_instance':
                    result = await handleSwapInstance(args);
                    break;
                case 'detach_instance':
                    result = await handleDetachInstance(args);
                    break;
                case 'set_auto_layout':
                    result = await handleSetAutoLayout(args);
                    break;
                case 'wrap_in_auto_layout':
                    result = await handleWrapInAutoLayout(args);
                    break;
                case 'run_commands':
                    result = await handleRunCommands(args);
                    break;
                default:
                    throw new Error(`Tool ${toolName} not implemented in plugin.`);
            }
            figma.ui.postMessage({ type: 'mcp_tool_result', messageId, payload: { messageId, result } });
        }
        catch (error) {
            figma.ui.postMessage({ type: 'mcp_tool_result', messageId, payload: { messageId, error: error.message || String(error) } });
        }
    }
};
async function handleRunCommands(args) {
    const { commands } = args;
    if (!Array.isArray(commands))
        throw new Error('commands must be an array');
    const results = [];
    for (const cmd of commands) {
        const actualTool = cmd.tool === 'generate_figma_design' ? 'create_nodes' : (cmd.tool || cmd.toolName);
        let res;
        switch (actualTool) {
            case 'create_nodes':
                res = await handleCreateNodes(cmd.args || {});
                break;
            case 'update_nodes':
                res = await handleUpdateNodes(cmd.args || {});
                break;
            case 'delete_nodes':
                res = await handleDeleteNodes(cmd.args || {});
                break;
            case 'duplicate_nodes':
                res = await handleDuplicateNodes(cmd.args || {});
                break;
            case 'get_reactions':
                res = await handleGetReactions(cmd.args || {});
                break;
            case 'set_reactions':
                res = await handleSetReactions(cmd.args || {});
                break;
            case 'ensure_variants':
                res = await handleEnsureVariants(cmd.args || {});
                break;
            case 'export_image':
                res = await handleExportImage(cmd.args || {});
                break;
            case 'list_images':
                res = await handleListImages(cmd.args || {});
                break;
            case 'set_image_fill':
                res = await handleSetImageFill(cmd.args || {});
                break;
            case 'create_node_from_svg':
                res = await handleCreateNodeFromSvg(cmd.args || {});
                break;
            case 'create_instance':
                res = await handleCreateInstance(cmd.args || {});
                break;
            case 'set_prototype_start':
            case 'set_flow_starting_point':
                res = await handleSetPrototypeStart(cmd.args || {});
                break;
            case 'find_nodes':
                res = await handleFindNodes(cmd.args || {});
                break;
            case 'select_nodes':
            case 'zoom_to_nodes':
                res = await handleSelectNodes(cmd.args || {});
                break;
            case 'create_variable_collection':
                res = await handleCreateVariableCollection(cmd.args || {});
                break;
            case 'create_variable':
                res = await handleCreateVariable(cmd.args || {});
                break;
            case 'bind_variable':
                res = await handleBindVariable(cmd.args || {});
                break;
            case 'create_component':
                res = await handleCreateComponent(cmd.args || {});
                break;
            case 'swap_instance':
                res = await handleSwapInstance(cmd.args || {});
                break;
            case 'detach_instance':
                res = await handleDetachInstance(cmd.args || {});
                break;
            case 'set_auto_layout':
                res = await handleSetAutoLayout(cmd.args || {});
                break;
            case 'wrap_in_auto_layout':
                res = await handleWrapInAutoLayout(cmd.args || {});
                break;
            default: throw new Error(`Tool ${actualTool} not supported in run_commands`);
        }
        results.push(res);
    }
    return { results };
}
// --- CORE UTILITIES ---
function safeMixed(val) {
    if (val === figma.mixed)
        return "mixed";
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
        let hex = val.replace('#', '');
        if (hex.length === 3)
            hex = hex.split('').map(c => c + c).join('');
        if (hex.length === 6 || hex.length === 8) {
            const r = parseInt(hex.slice(0, 2), 16) / 255;
            const g = parseInt(hex.slice(2, 4), 16) / 255;
            const b = parseInt(hex.slice(4, 6), 16) / 255;
            if (hex.length === 8) {
                const a = parseInt(hex.slice(6, 8), 16) / 255;
                return { r, g, b, a };
            }
            return { r, g, b };
        }
        return null;
    }
    if (typeof val === 'object' && 'r' in val && 'g' in val && 'b' in val) {
        return val;
    }
    return null;
}
function createSolidPaint(colorVal) {
    const c = parseColor(colorVal);
    if (!c)
        return null;
    if ('a' in c) {
        return { type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: c.a };
    }
    return { type: 'SOLID', color: c };
}
async function loadFontWithFallback(family, style) {
    try {
        const font = { family, style };
        await figma.loadFontAsync(font);
        return { fontName: font };
    }
    catch (e) {
        try {
            const fallback = { family: 'Roboto', style: 'Regular' };
            await figma.loadFontAsync(fallback);
            return { fontName: fallback, warning: `Font ${family} not found, fell back to Roboto` };
        }
        catch (e2) {
            const sysFallback = { family: 'Inter', style: 'Regular' };
            await figma.loadFontAsync(sysFallback);
            return { fontName: sysFallback, warning: `Font ${family} and Roboto not found, fell back to Inter` };
        }
    }
}
// --- READ LOGIC ---
async function handleListPages() {
    return figma.root.children.map(page => ({
        id: page.id,
        name: page.name,
        type: 'PAGE',
        topLevelFrames: page.children.filter(n => n.type === 'FRAME').map(f => ({
            id: f.id,
            name: f.name,
            width: f.width,
            height: f.height
        }))
    }));
}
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
    if (!node)
        throw new Error('Node not found by ID/name, and no selection active.');
    const maxDepth = args?.depth || 6;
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
        if ('fills' in n)
            data.fills = safeMixed(n.fills);
        if ('strokes' in n)
            data.strokes = safeMixed(n.strokes);
        if ('cornerRadius' in n)
            data.cornerRadius = safeMixed(n.cornerRadius);
        if (n.type === 'TEXT' && 'characters' in n) {
            data.characters = safeMixed(n.characters);
            data.fontSize = safeMixed(n.fontSize);
            data.fontName = safeMixed(n.fontName);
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
        paints: safeMixed(s.paints)
    }));
    const textStyles = figma.getLocalTextStyles().map(s => ({
        id: s.id,
        name: s.name,
        fontName: safeMixed(s.fontName),
        fontSize: safeMixed(s.fontSize),
        letterSpacing: safeMixed(s.letterSpacing),
        lineHeight: safeMixed(s.lineHeight)
    }));
    return {
        collections: collections.map(c => ({ id: c.id, name: c.name, modes: c.modes })),
        variables: variables.map(v => ({ id: v.id, name: v.name, type: v.resolvedType, valuesByMode: v.valuesByMode })),
        paintStyles,
        textStyles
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
    const { parentId, node: jsonNode } = args;
    const warnings = [];
    const createdIds = [];
    let parent = null;
    if (parentId) {
        parent = figma.getNodeById(parentId);
        if (!parent)
            warnings.push(`Parent ID ${parentId} not found. Using currentPage.`);
    }
    if (!parent)
        parent = figma.currentPage;
    async function build(data) {
        let n;
        try {
            if (data.type === 'FRAME')
                n = figma.createFrame();
            else if (data.type === 'RECTANGLE')
                n = figma.createRectangle();
            else if (data.type === 'ELLIPSE')
                n = figma.createEllipse();
            else if (data.type === 'TEXT') {
                n = figma.createText();
                const family = data.fontName?.family || 'Inter';
                const style = data.fontName?.style || 'Regular';
                const loaded = await loadFontWithFallback(family, style);
                if (loaded.warning)
                    warnings.push(loaded.warning);
                n.fontName = loaded.fontName;
                if (data.characters)
                    n.characters = String(data.characters);
                if (data.fontSize)
                    n.fontSize = data.fontSize;
            }
            else {
                warnings.push(`Unsupported node type: ${data.type}`);
                return null;
            }
            createdIds.push(n.id);
            if (data.name)
                n.name = data.name;
            if (data.width !== undefined && data.height !== undefined && n.type !== 'TEXT') {
                n.resize(data.width, data.height);
            }
            if (data.x !== undefined)
                n.x = data.x;
            if (data.y !== undefined)
                n.y = data.y;
            if ('layoutMode' in data && 'layoutMode' in n) {
                n.layoutMode = data.layoutMode;
                if (data.primaryAxisAlignItems)
                    n.primaryAxisAlignItems = data.primaryAxisAlignItems;
                if (data.counterAxisAlignItems)
                    n.counterAxisAlignItems = data.counterAxisAlignItems;
                if (data.itemSpacing)
                    n.itemSpacing = data.itemSpacing;
                if (data.padding) {
                    if (typeof data.padding === 'number') {
                        n.paddingTop = data.padding;
                        n.paddingBottom = data.padding;
                        n.paddingLeft = data.padding;
                        n.paddingRight = data.padding;
                    }
                    else {
                        if (data.padding.top !== undefined)
                            n.paddingTop = data.padding.top;
                        if (data.padding.bottom !== undefined)
                            n.paddingBottom = data.padding.bottom;
                        if (data.padding.left !== undefined)
                            n.paddingLeft = data.padding.left;
                        if (data.padding.right !== undefined)
                            n.paddingRight = data.padding.right;
                    }
                }
            }
            if (data.fill) {
                const paint = createSolidPaint(data.fill);
                if (paint && 'fills' in n)
                    n.fills = [paint];
                else
                    warnings.push(`Invalid fill format: ${JSON.stringify(data.fill)}`);
            }
            if (data.stroke) {
                const paint = createSolidPaint(data.stroke);
                if (paint && 'strokes' in n)
                    n.strokes = [paint];
            }
            if (data.strokeWeight !== undefined && 'strokeWeight' in n) {
                n.strokeWeight = data.strokeWeight;
            }
            if (data.cornerRadius !== undefined && 'cornerRadius' in n) {
                n.cornerRadius = data.cornerRadius; // any cast for simplicity
            }
            if (data.opacity !== undefined && 'opacity' in n) {
                n.opacity = data.opacity;
            }
            if (data.children && 'appendChild' in n) {
                for (const c of data.children) {
                    const childNode = await build(c);
                    if (childNode)
                        n.appendChild(childNode);
                }
            }
            return n;
        }
        catch (e) {
            warnings.push(`Error building node: ${e.message}`);
            return null;
        }
    }
    const rootNode = await build(jsonNode);
    if (!rootNode)
        throw new Error("Failed to build root node.");
    if ('appendChild' in parent) {
        parent.appendChild(rootNode);
    }
    figma.currentPage.selection = [rootNode];
    figma.viewport.scrollAndZoomIntoView([rootNode]);
    return { summary: `Created ${createdIds.length} nodes`, changedIds: createdIds, rootId: rootNode.id, createdIds, warnings };
}
async function handleUpdateNodes(args) {
    const { patches } = args;
    if (!Array.isArray(patches))
        throw new Error('patches must be an array');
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
        try {
            if (fields.name)
                node.name = fields.name;
            if (fields.x !== undefined)
                node.x = fields.x;
            if (fields.y !== undefined)
                node.y = fields.y;
            if (fields.width !== undefined && fields.height !== undefined && node.type !== 'TEXT') {
                node.resize(fields.width, fields.height);
            }
            if (fields.fill && 'fills' in node) {
                const paint = createSolidPaint(fields.fill);
                if (paint)
                    node.fills = [paint];
            }
            if (node.type === 'TEXT') {
                if (fields.characters !== undefined) {
                    const font = node.fontName !== figma.mixed ? node.fontName : { family: 'Inter', style: 'Regular' };
                    await figma.loadFontAsync(font);
                    node.characters = String(fields.characters);
                }
            }
            results.push({ id, status: 'updated' });
        }
        catch (e) {
            results.push({ id, status: 'error', message: e.message });
        }
    }
    return { summary: `Updated ${results.length} nodes`, changedIds: results.map(r => r.id).filter(id => id), results };
}
async function handleDeleteNodes(args) {
    const { ids } = args;
    if (!Array.isArray(ids))
        throw new Error('ids must be an array');
    const results = [];
    for (const id of ids) {
        const node = figma.getNodeById(id);
        if (node) {
            node.remove();
            results.push({ id, status: 'deleted' });
        }
        else {
            results.push({ id, status: 'not_found' });
        }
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
    return { summary: `Duplicated ${results.length} nodes`, changedIds: results.map(r => r.newId).filter(id => id), results };
}
// --- PHASE 2: ANIMATIONS & MEDIA ---
async function handleGetReactions(args) {
    const node = resolveNode(args);
    if (!node || !('reactions' in node))
        throw new Error('Node not found or does not support reactions.');
    return { reactions: safeMixed(node.reactions) };
}
async function handleSetReactions(args) {
    const { nodeId, reactions } = args;
    const node = figma.getNodeById(nodeId);
    if (!node || !('reactions' in node))
        throw new Error('Node not found or cannot have reactions');
    const warnings = [];
    if (!Array.isArray(reactions))
        throw new Error('reactions must be an array');
    node.reactions = reactions; // We trust the payload shape to be valid Figma Reactions for now
    return { summary: `Set reactions on ${nodeId}`, changedIds: [nodeId], reactions: safeMixed(node.reactions), warnings };
}
async function handleEnsureVariants(args) {
    const { nodeIds, propertyName = "State", variantNames } = args;
    if (!Array.isArray(nodeIds) || nodeIds.length < 2)
        throw new Error("Need at least 2 node IDs to combine");
    const nodes = nodeIds.map(id => figma.getNodeById(id)).filter(n => n?.type === 'FRAME' || n?.type === 'COMPONENT');
    if (nodes.length < 2)
        throw new Error("Could not find enough valid frames/components to combine");
    const components = nodes.map(n => {
        if (n.type === 'COMPONENT')
            return n;
        // Wrap frames in components safely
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
    const componentSet = figma.combineAsVariants(components, figma.currentPage);
    componentSet.name = components[0].name.split('/')[0] || 'VariantSet';
    if (variantNames && variantNames.length === components.length) {
        for (let i = 0; i < components.length; i++) {
            components[i].name = `${propertyName}=${variantNames[i]}`;
        }
    }
    figma.currentPage.selection = [componentSet];
    return { summary: `Created component set ${componentSet.name}`, changedIds: [componentSet.id], componentSetId: componentSet.id, variantIds: components.map(c => c.id) };
}
async function handleExportImage(args) {
    const node = resolveNode(args);
    if (!node)
        throw new Error("No node found");
    const format = args.format || 'PNG';
    const scale = args.scale || 1;
    const bytes = await node.exportAsync({ format, constraint: { type: 'SCALE', value: scale } });
    const base64 = figma.base64Encode(bytes);
    let mimeType = 'image/png';
    if (format === 'JPG')
        mimeType = 'image/jpeg';
    if (format === 'SVG')
        mimeType = 'image/svg+xml';
    if (format === 'PDF')
        mimeType = 'application/pdf';
    return { base64, mimeType, filename: `${node.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${format.toLowerCase()}` };
}
async function handleListImages(args) {
    const node = resolveNode(args);
    if (!node)
        throw new Error("No node found");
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
async function handleSetImageFill(args) {
    const { nodeId, base64, imageHash, scaleMode = 'FILL' } = args;
    const node = figma.getNodeById(nodeId);
    if (!node || !('fills' in node))
        throw new Error("Node not found or cannot have fills");
    let hash = imageHash;
    if (base64) {
        const cleanBase64 = base64.replace(/^data:image\/\w+;base64,/, '');
        const bytes = figma.base64Decode(cleanBase64);
        const image = figma.createImage(bytes);
        hash = image.hash;
    }
    if (!hash)
        throw new Error("Must provide base64 or imageHash");
    const newFills = Array.isArray(node.fills) ? [...node.fills] : [];
    newFills.push({
        type: 'IMAGE',
        scaleMode,
        imageHash: hash
    });
    node.fills = newFills;
    return { summary: `Set image fill on ${nodeId}`, changedIds: [nodeId], nodeId, imageHash: hash };
}
async function handleCreateNodeFromSvg(args) {
    const { svg, parentId } = args;
    if (!svg)
        throw new Error("No svg string provided");
    const node = figma.createNodeFromSvg(svg);
    let parent = parentId ? figma.getNodeById(parentId) : figma.currentPage;
    if (!parent || !('appendChild' in parent))
        parent = figma.currentPage;
    parent.appendChild(node);
    return { summary: `Created SVG node`, changedIds: [node.id], rootId: node.id };
}
async function handleCreateInstance(args) {
    const { componentId, parentId, x, y } = args;
    const comp = figma.getNodeById(componentId);
    if (!comp || comp.type !== 'COMPONENT')
        throw new Error("Must provide a valid COMPONENT ID");
    const instance = comp.createInstance();
    let parent = parentId ? figma.getNodeById(parentId) : figma.currentPage;
    if (!parent || !('appendChild' in parent))
        parent = figma.currentPage;
    parent.appendChild(instance);
    if (x !== undefined)
        instance.x = x;
    if (y !== undefined)
        instance.y = y;
    return { summary: `Created instance of ${comp.name}`, changedIds: [instance.id], rootId: instance.id };
}
async function handleSetPrototypeStart(args) {
    const { frameId, nodeId, name = 'Flow 1' } = args;
    const targetId = frameId || nodeId;
    const node = figma.getNodeById(targetId);
    if (!node || node.type !== 'FRAME')
        throw new Error("Must provide a valid FRAME ID for starting point");
    const existing = figma.currentPage.flowStartingPoints.filter(f => f.nodeId !== targetId);
    figma.currentPage.flowStartingPoints = [...existing, { nodeId: targetId, name }];
    return { summary: `Set prototype start on ${node.name}`, changedIds: [targetId], flowStartingPoints: figma.currentPage.flowStartingPoints };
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
            throw new Error("Invalid pageId");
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
        parentId: n.parent ? n.parent.id : null
    }));
    return { summary: `Found ${nodes.length} nodes`, changedIds: [], nodes };
}
async function handleSelectNodes(args) {
    const { nodeIds } = args;
    if (!nodeIds || nodeIds.length === 0)
        throw new Error("nodeIds array required");
    const nodes = nodeIds.map((id) => figma.getNodeById(id)).filter((n) => n);
    figma.currentPage.selection = nodes;
    figma.viewport.scrollAndZoomIntoView(nodes);
    return { summary: `Selected and zoomed to ${nodes.length} nodes`, changedIds: nodes.map(n => n.id) };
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
    return { summary: `Created variable collection ${name}`, changedIds: [], collectionId: collection.id };
}
async function handleCreateVariable(args) {
    const { collectionId, name, resolvedType, valuesByMode } = args;
    const collection = figma.variables.getVariableCollectionById(collectionId);
    if (!collection)
        throw new Error("Invalid collectionId");
    const variable = figma.variables.createVariable(name, collectionId, resolvedType);
    if (valuesByMode) {
        for (const [modeName, value] of Object.entries(valuesByMode)) {
            const mode = collection.modes.find(m => m.name === modeName);
            if (mode) {
                variable.setValueForMode(mode.modeId, value);
            }
        }
    }
    return { summary: `Created variable ${name}`, changedIds: [], variableId: variable.id };
}
async function handleBindVariable(args) {
    const { nodeId, field, variableId } = args;
    const node = figma.getNodeById(nodeId);
    if (!node)
        throw new Error("Invalid nodeId");
    const variable = figma.variables.getVariableById(variableId);
    if (!variable)
        throw new Error("Invalid variableId");
    if (field === 'fills' || field === 'strokes') {
        const paints = node[field];
        if (paints && paints.length > 0) {
            const newPaints = [{ ...paints[0] }];
            newPaints[0] = figma.variables.setBoundVariableForPaint(newPaints[0], 'color', variable);
            node[field] = newPaints;
        }
    }
    else {
        node.setBoundVariable(field, variableId);
    }
    return { summary: `Bound variable ${variable.name} to ${field}`, changedIds: [nodeId] };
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
        throw new Error("No node to componentize");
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
        throw new Error("Invalid instanceId");
    if (!comp || comp.type !== 'COMPONENT')
        throw new Error("Invalid componentId");
    await instance.swapComponent(comp);
    return { summary: `Swapped instance to ${comp.name}`, changedIds: [instanceId] };
}
async function handleDetachInstance(args) {
    const { instanceId } = args;
    const instance = figma.getNodeById(instanceId);
    if (!instance || instance.type !== 'INSTANCE')
        throw new Error("Invalid instanceId");
    const frame = instance.detachInstance();
    return { summary: `Detached instance`, changedIds: [frame.id], frameId: frame.id };
}
async function handleSetAutoLayout(args) {
    const { nodeId, layoutMode, itemSpacing, padding, primaryAxisAlignItems, counterAxisAlignItems, layoutSizingHorizontal, layoutSizingVertical } = args;
    const node = figma.getNodeById(nodeId);
    if (!node || !('layoutMode' in node))
        throw new Error("Node does not support layoutMode");
    node.layoutMode = layoutMode;
    if (itemSpacing !== undefined)
        node.itemSpacing = itemSpacing;
    if (padding !== undefined) {
        node.paddingLeft = padding;
        node.paddingRight = padding;
        node.paddingTop = padding;
        node.paddingBottom = padding;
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
        throw new Error("No valid nodes provided");
    const frame = figma.createFrame();
    const parent = nodes[0].parent || figma.currentPage;
    parent.appendChild(frame);
    frame.layoutMode = layoutMode;
    frame.name = "Auto Layout Frame";
    for (const n of nodes) {
        frame.appendChild(n);
    }
    return { summary: `Wrapped ${nodes.length} nodes in auto-layout`, changedIds: [frame.id], frameId: frame.id };
}
