import fs from 'fs';

async function fetchFigma(toolName, args) {
  const res = await fetch('http://localhost:3030/call', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ toolName, args })
  });
  return await res.json();
}

async function run() {
  console.log('--- Phase 2 Acceptance Test ---');
  
  console.log('\n1. Test SVG Creation...');
  const svgRes = await fetchFigma('create_node_from_svg', {
    svg: `<svg width="100" height="100"><circle cx="50" cy="50" r="40" fill="#32a852" /></svg>`
  });
  if (!svgRes.ok) throw new Error('Failed to create SVG: ' + JSON.stringify(svgRes));
  const svgId = svgRes.result.rootId;
  console.log('SVG created with ID:', svgId);

  console.log('\n2. Test Variants...');
  // First create two frames
  const rect1 = await fetchFigma('create_nodes', { node: { type: 'FRAME', width: 100, height: 100, fill: '#ff0000', name: 'Red' } });
  const rect2 = await fetchFigma('create_nodes', { node: { type: 'FRAME', width: 100, height: 100, fill: '#0000ff', name: 'Blue' } });
  
  const vRes = await fetchFigma('ensure_variants', {
    nodeIds: [rect1.result.rootId, rect2.result.rootId],
    propertyName: 'Color',
    variantNames: ['Red', 'Blue']
  });
  if (!vRes.ok) throw new Error('Failed to create variants: ' + JSON.stringify(vRes));
  console.log('Component Set created with ID:', vRes.result.componentSetId);
  const v1Id = vRes.result.variantIds[0];
  const v2Id = vRes.result.variantIds[1];
  
  console.log('\n3. Test Reactions...');
  const setReactRes = await fetchFigma('set_reactions', {
    nodeId: v1Id,
    reactions: [
      {
        trigger: { type: "ON_CLICK" },
        actions: [
          { 
            type: "NODE", 
            destinationId: v2Id, 
            navigation: "CHANGE_TO", 
            transition: { type: "SMART_ANIMATE", easing: { type: "EASE_OUT" }, duration: 0.3 }
          }
        ]
      }
    ]
  });
  if (!setReactRes.ok) throw new Error('Failed to set reactions: ' + JSON.stringify(setReactRes));
  console.log('Reactions set:', JSON.stringify(setReactRes.result.reactions));

  const getReactRes = await fetchFigma('get_reactions', { nodeId: v1Id });
  console.log('Reactions read:', JSON.stringify(getReactRes.result.reactions));
  
  console.log('\n4. Test Export Image...');
  const exportRes = await fetchFigma('export_image', { nodeId: svgId, format: 'SVG' });
  if (!exportRes.ok) throw new Error('Failed to export image: ' + JSON.stringify(exportRes));
  console.log(`Exported SVG successfully. Mime: ${exportRes.result.mimeType}, Filename: ${exportRes.result.filename}`);
  // base64 is in exportRes.result.base64

  console.log('\n5. Test Set Image Fill & List Images...');
  // A tiny 1x1 transparent PNG base64
  const tinyPng = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
  const setImgRes = await fetchFigma('set_image_fill', { nodeId: rect2.result.rootId, base64: tinyPng });
  if (!setImgRes.ok) throw new Error('Failed to set image fill: ' + JSON.stringify(setImgRes));
  console.log('Image filled, Hash:', setImgRes.result.imageHash);

  const listImgRes = await fetchFigma('list_images', { nodeId: rect2.result.rootId });
  console.log('Listed images:', listImgRes.result.images);
  
  console.log('\n✅ ALL TESTS PASSED!');
}

run().catch(console.error);
