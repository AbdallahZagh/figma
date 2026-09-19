#!/usr/bin/env node
/**
 * Antigravity-friendly Figma bridge CLI (no MCP tool runner needed).
 *
 * Usage:
 *   node figma-cli.mjs health
 *   node figma-cli.mjs vars
 *   node figma-cli.mjs context
 *   node figma-cli.mjs shot
 *   node figma-cli.mjs draw '{"text":"Hello"}'
 *
 * Requires: mcp-server running on :3030 + Figma plugin Connected.
 * For context/shot: select a frame in Figma first.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const base = process.env.FIGMA_BRIDGE_URL || 'http://127.0.0.1:3030';
const [,, cmd = 'health', ...rest] = process.argv;

async function call(toolName, args = {}) {
  const res = await fetch(`${base}/call`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ toolName, args }),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch {
    throw new Error(`Bridge returned non-JSON (${res.status}): ${text.slice(0, 200)}`);
  }
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data.result ?? data;
}

function out(value) {
  const s = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  process.stdout.write(s + (s.endsWith('\n') ? '' : '\n'));
}

async function main() {
  if (cmd === 'health') {
    const res = await fetch(`${base}/health`);
    out(await res.json());
    return;
  }
  if (cmd === 'vars' || cmd === 'get_variable_defs') {
    out(await call('get_variable_defs'));
    return;
  }
  if (cmd === 'context' || cmd === 'get_design_context') {
    out(await call('get_design_context', {}));
    return;
  }
  if (cmd === 'shot' || cmd === 'get_screenshot') {
    const result = await call('get_screenshot', {});
    if (result?.imageBase64) {
      const file = resolve(process.cwd(), `figma-shot-${Date.now()}.png`);
      writeFileSync(file, Buffer.from(result.imageBase64, 'base64'));
      out({ saved: file, bytes: Buffer.from(result.imageBase64, 'base64').length });
    } else {
      out(result);
    }
    return;
  }
  if (cmd === 'draw' || cmd === 'generate_figma_design') {
    const layout = rest[0] ? JSON.parse(rest[0]) : { text: 'Generated' };
    out(await call('generate_figma_design', { layout }));
    return;
  }
  console.error(`Unknown command: ${cmd}
Commands: health | vars | context | shot | draw`);
  process.exit(1);
}

main().catch((err) => {
  console.error(String(err.message || err));
  process.exit(1);
});
