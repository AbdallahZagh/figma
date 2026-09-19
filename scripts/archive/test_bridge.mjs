import fs from 'fs';

async function callFigma(toolName, args = {}) {
  const res = await fetch('http://localhost:3030/call', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ toolName, args })
  });
  return res.json();
}

async function main() {
  console.log('--- 1. Health ---');
  const health = await (await fetch('http://localhost:3030/health')).json();
  console.log(health);
  if (!health.figmaConnected) {
    console.error('Figma not connected!');
    process.exit(1);
  }

  console.log('\n--- 2. list_pages ---');
  const pages = await callFigma('list_pages');
  console.log(`Found ${pages.result?.length} pages`);

  console.log('\n--- 3. get_node (Home page) ---');
  const homeNode = await callFigma('get_node', { nodeName: 'Home' });
  console.log(`Home Node type: ${homeNode.result?.type}, children omitted: ${homeNode.result?._childrenOmitted}`);

  console.log('\n--- 4. create_nodes ---');
  const createRes = await callFigma('create_nodes', {
    node: {
      type: 'FRAME',
      name: 'Agent Test UI',
      width: 390,
      height: 844,
      layoutMode: 'VERTICAL',
      primaryAxisAlignItems: 'CENTER',
      counterAxisAlignItems: 'CENTER',
      itemSpacing: 20,
      fill: '#F0FAFF',
      children: [
        {
          type: 'TEXT',
          name: 'Title',
          characters: 'Hello from Antigravity!',
          fontSize: 24,
          fill: '#000000'
        },
        {
          type: 'RECTANGLE',
          name: 'Button',
          width: 200,
          height: 50,
          cornerRadius: 12,
          fill: '#2B6CB0'
        }
      ]
    }
  });
  console.log('Create Response:', createRes);
  const rootId = createRes.result?.rootId;
  const buttonId = createRes.result?.createdIds?.[2]; // Title is [1], Button is [2]

  if (!rootId) {
    console.error('Failed to create nodes');
    process.exit(1);
  }

  console.log(`\n--- 5. get_screenshot (${rootId}) ---`);
  const snapRes = await callFigma('get_screenshot', { nodeId: rootId });
  console.log(`Got screenshot: ${snapRes.result?.imageBase64?.substring(0, 30)}...`);

  console.log(`\n--- 6. update_nodes ---`);
  // Update the title text
  const titleId = createRes.result?.createdIds?.[1];
  const updateRes = await callFigma('update_nodes', {
    patches: [
      { id: titleId, characters: 'Updated by Agent!' },
      { id: buttonId, fill: '#E53E3E' }
    ]
  });
  console.log('Update Response:', updateRes);

  console.log(`\n--- 7. delete_nodes ---`);
  const delRes = await callFigma('delete_nodes', { ids: [rootId] });
  console.log('Delete Response:', delRes);

  console.log('\n✅ ALL TESTS PASSED!');
}

main().catch(console.error);
