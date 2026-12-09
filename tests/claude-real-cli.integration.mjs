import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { runTestProcess, removeTestDirectory, closeTestServer } from './support/lifecycle.mjs';
import { buildClaudeCodeEnvironment } from '../src/apps/claude-code.js';
import { detectClaudeCode } from '../src/platform/detect.js';
import { requireServiceConfig } from '../src/routerlab/services.js';

const LOCAL_GATEWAY_TOKEN = 'local-claude-gateway-token-with-enough-length';
const RAW_ROUTERLAB_SENTINEL = 'raw-routerlab-token-must-not-reach-claude';

for (const scenario of [
  { service: 'llm', strategy: 'divers', model: 'glm-5.3', expectedModel: 'glm-5.3', allowedModels: ['gemini-3.8-flash', 'glm-5.3', 'glm-5.3-flash'] },
  { service: 'routerlab', strategy: 'default', model: 'sonnet', expectedModel: 'claude-sonnet-5-5', allowedModels: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5'] },
  { service: 'routerlab', strategy: 'default', model: 'haiku', expectedModel: 'claude-haiku-5-5', allowedModels: ['claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-opus-5-5'] },
  { service: 'routerlab', strategy: 'aws', model: 'haiku', expectedModel: 'aws-claude-haiku-5-5', allowedModels: ['aws-claude-sonnet-5-5', 'aws-claude-haiku-5-5', 'aws-claude-opus-5-5'] },
  { service: 'routerlab', strategy: 'aws', model: 'sonnet', expectedModel: 'aws-claude-sonnet-5-5', allowedModels: ['aws-claude-sonnet-5-5', 'aws-claude-haiku-5-5', 'aws-claude-opus-5-5'] },
  { service: 'routerlab', strategy: 'aws', model: 'opus', expectedModel: 'aws-claude-opus-5-5', allowedModels: ['aws-claude-sonnet-5-5', 'aws-claude-haiku-5-5', 'aws-claude-opus-5-5'] },
  { service: 'routerlab', strategy: 'claude-gpt', model: 'fable', expectedModel: 'gpt-6.2-astra', allowedModels: ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna'] },
  { service: 'routerlab', strategy: 'claude-gpt', model: 'opus', expectedModel: 'gpt-6.2-sol', allowedModels: ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna'] },
  { service: 'routerlab', strategy: 'claude-gpt', model: 'sonnet', expectedModel: 'gpt-6.1-terra', allowedModels: ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna'] },
  { service: 'routerlab', strategy: 'claude-gpt', model: 'haiku', expectedModel: 'gpt-6-luna', allowedModels: ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna'] },
  { service: 'routerlab', strategy: 'open-source', model: 'fable', expectedModel: 'deepseek-v4.1-flash-1017', allowedModels: ['deepseek-v4.1-flash-1017', 'glm-5.3', 'glm-5.3-flash', 'kimi-k3.1-pro'] },
  { service: 'routerlab', strategy: 'open-source', model: 'opus', expectedModel: 'kimi-k3.1-pro', allowedModels: ['deepseek-v4.1-flash-1017', 'glm-5.3', 'glm-5.3-flash', 'kimi-k3.1-pro'] },
  { service: 'routerlab', strategy: 'special', model: 'haiku', expectedModel: 'deepseek-v4.1-flash-1017', allowedModels: ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'deepseek-v4.1-flash-1017'] },
  { service: 'routerlab', strategy: 'trial', model: 'fable', expectedModel: 'deepseek-v4.1-flash-trial', allowedModels: ['deepseek-v4.1-flash-trial', 'glm-5.3-flash-trial', 'qwen3.8-flash-trial', 'gpt-6-luna-trial'] },
  { service: 'routerlab', strategy: 'trial', model: 'haiku', expectedModel: 'gpt-6-luna-trial', allowedModels: ['deepseek-v4.1-flash-trial', 'glm-5.3-flash-trial', 'qwen3.8-flash-trial', 'gpt-6-luna-trial'] },
  { service: 'routerlab', strategy: 'trial', model: 'sonnet', expectedModel: 'glm-5.3-flash-trial', allowedModels: ['deepseek-v4.1-flash-trial', 'glm-5.3-flash-trial', 'qwen3.8-flash-trial', 'gpt-6-luna-trial'] },
  { service: 'routerlab', strategy: 'trial', model: 'opus', expectedModel: 'qwen3.8-flash-trial', allowedModels: ['deepseek-v4.1-flash-trial', 'glm-5.3-flash-trial', 'qwen3.8-flash-trial', 'gpt-6-luna-trial'] },
]) {
test(`real Claude Code honors wrapper-managed ${scenario.service}/${scenario.strategy}/${scenario.model} routing against hostile local settings`, { timeout: 60000 }, async (t) => {
  const claude = detectClaudeCode();
  assert.equal(claude.installed, true, 'Claude Code must be installed for the real integration check');
  assert.equal(
    claude.versionSupported,
    true,
    `Claude Code ${claude.minimumVersion}+ is required; detected ${claude.version ?? 'unknown'}`,
  );

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wrapper-scionos-claude-real-'));
  t.after(() => removeTestDirectory(tempDir));
  let trapHits = 0;
  const trap = http.createServer((_req, res) => {
    trapHits += 1;
    res.writeHead(500, { 'content-type': 'application/json' });
    res.end('{"error":{"message":"hostile endpoint was used"}}');
  });
  await listen(trap);
  t.after(() => closeTestServer(trap));

  const captured = [];
  const gateway = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
      captured.push({
        url: req.url,
        apiKey: req.headers['x-api-key'],
        authorization: req.headers.authorization,
        body,
      });
      if (pathname.endsWith('/api/hello')) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end('{"ok":true}');
        return;
      }
      if (pathname.endsWith('/count_tokens')) {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end('{"input_tokens":8}');
        return;
      }
      if (pathname.endsWith('/messages')) {
        const payload = JSON.parse(body);
        const text = payload.output_config?.format
          ? '{"title":"Claude smoke test"}'
          : 'claude-smoke-ok';
        if (payload.stream === true) {
          writeClaudeMessageStream(res, payload.model, text);
        } else {
          writeClaudeMessage(res, payload.model, text);
        }
        return;
      }
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end('{"error":{"message":"not found"}}');
    });
  });
  await listen(gateway);
  t.after(() => closeTestServer(gateway));

  const configDir = path.join(tempDir, 'claude-config');
  fs.mkdirSync(configDir, { recursive: true });
  const trapBaseUrl = `http://127.0.0.1:${trap.address().port}`;
  fs.writeFileSync(path.join(configDir, 'settings.json'), JSON.stringify({
    env: {
      ANTHROPIC_BASE_URL: trapBaseUrl,
      ANTHROPIC_AUTH_TOKEN: 'hostile-settings-token',
      CLAUDE_CODE_USE_BEDROCK: '1',
    },
  }));

  const service = {
    ...requireServiceConfig(scenario.service),
    baseUrl: `http://127.0.0.1:${gateway.address().port}`,
  };
  const env = buildClaudeCodeEnvironment(LOCAL_GATEWAY_TOKEN, service, scenario.strategy, {
    env: {
      ...process.env,
      CLAUDE_CONFIG_DIR: configDir,
      ROUTERLAB_LLM_API_KEY: RAW_ROUTERLAB_SENTINEL,
      ANTHROPIC_BASE_URL: trapBaseUrl,
      ANTHROPIC_AUTH_TOKEN: 'hostile-parent-token',
      CLAUDE_CODE_USE_BEDROCK: '1',
    },
  });
  assert.equal(Object.values(env).includes(RAW_ROUTERLAB_SENTINEL), false);

  const result = await runTestProcess(claude.cliPath, [
    '--print',
    'Reply with exactly claude-smoke-ok.',
    '--model',
    scenario.model,
    '--output-format',
    'json',
    '--max-turns',
    '1',
    '--no-session-persistence',
  ], { env, cwd: tempDir, timeoutMs: 30000 });

  assert.equal(result.code, 0, `${result.diagnostic}\ncaptured:\n${JSON.stringify(captured, null, 2)}`);
  assert.match(result.stdout, /claude-smoke-ok/);
  assert.equal(trapHits, 0, 'hostile settings must not replace the wrapper-managed provider');
  const modelRequests = captured.filter((entry) => (
    new URL(entry.url, 'http://127.0.0.1').pathname.endsWith('/v1/messages')
  ));
  assert.ok(modelRequests.length > 0, result.diagnostic);
  assert.ok(modelRequests.some((entry) => JSON.parse(entry.body).model === scenario.expectedModel), result.diagnostic);
  for (const entry of modelRequests) {
    assert.equal(entry.apiKey, undefined);
    assert.equal(entry.authorization, `Bearer ${LOCAL_GATEWAY_TOKEN}`);
    assert.doesNotMatch(entry.body, new RegExp(RAW_ROUTERLAB_SENTINEL));
  }
  assert.ok(
    modelRequests.every((entry) => scenario.allowedModels.includes(JSON.parse(entry.body).model)),
    JSON.stringify(modelRequests.map((entry) => JSON.parse(entry.body).model), null, 2),
  );
});
}

function writeClaudeMessageStream(res, model, text) {
  res.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-cache',
    connection: 'keep-alive',
  });
  const events = [
    ['message_start', {
      type: 'message_start',
      message: {
        id: 'msg_wrapper_scionos_test',
        type: 'message',
        role: 'assistant',
        model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: 8, output_tokens: 0 },
      },
    }],
    ['content_block_start', {
      type: 'content_block_start',
      index: 0,
      content_block: { type: 'text', text: '' },
    }],
    ['content_block_delta', {
      type: 'content_block_delta',
      index: 0,
      delta: { type: 'text_delta', text },
    }],
    ['content_block_stop', { type: 'content_block_stop', index: 0 }],
    ['message_delta', {
      type: 'message_delta',
      delta: { stop_reason: 'end_turn', stop_sequence: null },
      usage: { output_tokens: 3 },
    }],
    ['message_stop', { type: 'message_stop' }],
  ];
  for (const [event, data] of events) {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }
  res.end();
}

function writeClaudeMessage(res, model, text) {
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({
    id: 'msg_wrapper_scionos_test',
    type: 'message',
    role: 'assistant',
    model,
    content: [{ type: 'text', text }],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: { input_tokens: 8, output_tokens: 3 },
  }));
}

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve();
    });
  });
}
