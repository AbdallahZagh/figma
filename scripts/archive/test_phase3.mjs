import fs from 'fs';

async function fetchFigma(toolName, args) {
  const res = await fetch('http://localhost:3030/call', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ toolName, args })
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Tool ${toolName} failed: ` + JSON.stringify(data));
  return data.result;
}

async function run() {
  console.log('--- Phase 3 Acceptance Test ---');
  
  console.log('\n1. Test find_nodes...');
  const findRes = await fetchFigma('find_nodes', { query: 'Sign up' });
  console.log('Found nodes:', findRes.nodes.length);
  const signUpFrame = findRes.nodes.find(n => n.type === 'FRAME');
  if (!signUpFrame) throw new Error('Could not find Sign up frame');
  
  console.log('\n2. Test set_prototype_start...');
  const protoRes = await fetchFigma('set_prototype_start', { frameId: signUpFrame.id, name: 'Phase 3 Flow' });
  console.log(protoRes.summary);
  
  console.log('\n3. Test Components & Instances...');
  const rect1 = await fetchFigma('create_nodes', { node: { type: 'RECTANGLE', width: 50, height: 50, fill: '#ff0000', name: 'Base' } });
  
  const compRes = await fetchFigma('create_component', { nodeId: rect1.rootId });
  console.log(compRes.summary);
  
  const instRes = await fetchFigma('create_instance', { componentId: compRes.componentId, x: 100, y: 100 });
  console.log(instRes.summary);
  
  const detachRes = await fetchFigma('detach_instance', { instanceId: instRes.rootId });
  console.log(detachRes.summary);
  
  console.log('\n4. Test Variables...');
  const colRes = await fetchFigma('create_variable_collection', { name: 'Brand Colors', modes: ['Light'] });
  console.log(colRes.summary);
  
  const varRes = await fetchFigma('create_variable', {
    collectionId: colRes.collectionId,
    name: 'BrandPrimary',
    resolvedType: 'COLOR',
    valuesByMode: { 'Light': { r: 0.17, g: 0.41, b: 0.45, a: 1 } }
  });
  console.log(varRes.summary);
  
  const bindRes = await fetchFigma('bind_variable', { nodeId: detachRes.frameId, field: 'fills', variableId: varRes.variableId });
  console.log(bindRes.summary);
  
  console.log('\n5. Test Auto-layout...');
  const child1 = await fetchFigma('create_nodes', { node: { type: 'RECTANGLE', width: 20, height: 20, fill: '#000000' } });
  const child2 = await fetchFigma('create_nodes', { node: { type: 'RECTANGLE', width: 20, height: 20, fill: '#000000' } });
  
  const wrapRes = await fetchFigma('wrap_in_auto_layout', { nodeIds: [child1.rootId, child2.rootId], layoutMode: 'HORIZONTAL' });
  console.log(wrapRes.summary);
  
  const autoRes = await fetchFigma('set_auto_layout', { nodeId: wrapRes.frameId, layoutMode: 'VERTICAL', padding: 12, itemSpacing: 8 });
  console.log(autoRes.summary);
  
  console.log('\n6. Test select_nodes / zoom_to_nodes...');
  const selRes = await fetchFigma('select_nodes', { nodeIds: [wrapRes.frameId] });
  console.log(selRes.summary);
  
  console.log('\n✅ ALL PHASE 3 TESTS PASSED!');
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});
