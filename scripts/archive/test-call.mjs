/**
 * Smoke-test the Figma local bridge without Antigravity MCP tools.
 * Usage:
 *   1. npm start in mcp-server
 *   2. Open plugin in Figma until Status = Connected
 *   3. Select a frame (for get_design_context / get_screenshot)
 *   4. node test-call.mjs
 */
const base = 'http://localhost:3030';

async function main() {
  const health = await fetch(`${base}/health`).then((r) => r.json());
  console.log('health:', health);
  if (!health.figmaConnected) {
    console.error('Plugin not connected. Open Local MCP Bridge in Figma Desktop first.');
    process.exit(1);
  }

  const tokens = await fetch(`${base}/call`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ toolName: 'get_variable_defs', args: {} }),
  }).then((r) => r.json());
  console.log('get_variable_defs:', JSON.stringify(tokens, null, 2).slice(0, 2000));

  const ctx = await fetch(`${base}/call`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ toolName: 'get_design_context', args: {} }),
  }).then((r) => r.json());
  console.log('get_design_context:', JSON.stringify(ctx, null, 2).slice(0, 2000));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
