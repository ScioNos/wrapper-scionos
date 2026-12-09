import test from 'node:test';
import assert from 'node:assert/strict';
import { launchClaudeCode } from '../src/apps/claude-code.js';

const SUPPORTED_CLAUDE = {
  installed: true,
  cliPath: 'fake-claude',
  version: '2.1.296',
  versionSupported: true,
};

test('Claude Code starts Special with the GPT role mapping and DeepSeek as default subagent', async () => {
  const models = ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'deepseek-v4.1-flash-1017'];
  const options = {
    serviceValue: 'routerlab', strategyValue: 'special', token: 'test-token-with-enough-length',
    noPrompt: true, claudeArgs: [],
  };
  let childEnv;
  const dependencies = {
    detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
    fetchModelsFn: async () => ({ valid: true, models }),
    startLongRunningLlmProxyFn: async ({ allowedModels }) => {
      assert.deepEqual(allowedModels, models);
      return { baseUrl: 'http://127.0.0.1:43123', gatewayToken: 'local-test-token' };
    },
    runInteractiveCliFn: async (_path, _args, { env }) => { childEnv = env; return 0; },
    stopLongRunningLlmProxyFn: async () => {},
  };
  const prepared = await launchClaudeCode({ ...options, prepareOnly: true }, dependencies);
  const family = prepared.families.find(({ value }) => value === 'special');
  assert.equal(family.disabled, false);
  assert.equal(family.defaultSubagent, 'deepseek-v4.1-flash-1017');
  assert.ok(prepared.subagents.includes(family.defaultSubagent));

  await launchClaudeCode(options, dependencies);
  assert.equal(childEnv.ANTHROPIC_DEFAULT_FABLE_MODEL, 'gpt-6.2-astra');
  assert.equal(childEnv.ANTHROPIC_DEFAULT_OPUS_MODEL, 'gpt-6.2-sol');
  assert.equal(childEnv.ANTHROPIC_DEFAULT_SONNET_MODEL, 'gpt-6.1-terra');
  assert.equal(childEnv.ANTHROPIC_DEFAULT_HAIKU_MODEL, 'deepseek-v4.1-flash-1017');
  assert.equal(childEnv.CLAUDE_CODE_SUBAGENT_MODEL, 'deepseek-v4.1-flash-1017');
});

test('Trial launches only its new model mapping and fixes its subagent to the Trial route', async () => {
  const models = ['deepseek-v4.1-flash-trial', 'glm-5.3-flash-trial', 'qwen3.8-flash-trial', 'gpt-6-luna-trial', 'MiniMax-M3-trial'];
  for (const subagentModel of [null, 'deepseek-v4.1-flash-trial']) {
    let childEnv;
    let stops = 0;
    await launchClaudeCode({
      serviceValue: 'routerlab', strategyValue: 'trial', subagentModel,
      token: 'trial-token-with-enough-length', noPrompt: true, claudeArgs: [],
    }, {
      detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
      fetchModelsFn: async () => ({ valid: true, models }),
      startLongRunningLlmProxyFn: async ({ allowedModels }) => {
        assert.deepEqual(allowedModels, models);
        return { baseUrl: 'http://127.0.0.1:43123', gatewayToken: 'local-trial-token', server: {} };
      },
      runInteractiveCliFn: async (_path, _args, { env }) => { childEnv = env; },
      stopLongRunningLlmProxyFn: async () => { stops += 1; },
    });
    assert.equal(childEnv.ANTHROPIC_DEFAULT_FABLE_MODEL, 'deepseek-v4.1-flash-trial');
    assert.equal(childEnv.ANTHROPIC_DEFAULT_OPUS_MODEL, 'qwen3.8-flash-trial');
    assert.equal(childEnv.ANTHROPIC_DEFAULT_SONNET_MODEL, 'glm-5.3-flash-trial');
    assert.equal(childEnv.ANTHROPIC_DEFAULT_HAIKU_MODEL, 'gpt-6-luna-trial');
    assert.equal(childEnv.CLAUDE_CODE_SUBAGENT_MODEL, 'deepseek-v4.1-flash-trial');
    assert.equal(stops, 1);
  }
});

for (const scenario of [
  { strategy: 'default', name: 'Claude Native', version: '2.1.292', minimum: '2.1.293', models: ['claude-fable-5-1', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'] },
  { strategy: 'aws', name: 'Claude via AWS', version: '2.1.283', minimum: '2.1.284', models: ['aws-claude-haiku-5-5', 'aws-claude-sonnet-5-5', 'aws-claude-opus-5-5'] },
]) {
test(`${scenario.name} requires a compatible client before creating a proxy or launching`, async () => {
  let starts = 0;
  await assert.rejects(() => launchClaudeCode({
    serviceValue: 'routerlab',
    strategyValue: scenario.strategy,
    token: 'native-version-token-with-enough-length',
    noPrompt: true,
    claudeArgs: [],
  }, {
    detectClaudeCodeFn: () => ({ ...SUPPORTED_CLAUDE, version: scenario.version }),
    fetchModelsFn: async () => ({
      valid: true,
      models: scenario.models,
    }),
    startLongRunningLlmProxyFn: async () => { starts += 1; },
    runInteractiveCliFn: async () => assert.fail('an incompatible client must not launch'),
  }), (error) => error.code === 'unsupported_claude_version'
    && error.message.includes(scenario.minimum) && error.message.includes(scenario.name));
  assert.equal(starts, 0);
});
}

test('Claude Code targets the official service and receives the generated local proxy URL', async () => {
  const previousRouterlabBaseUrl = process.env.ROUTERLAB_BASE_URL;
  const previousAnthropicBaseUrl = process.env.ANTHROPIC_BASE_URL;
  process.env.ROUTERLAB_BASE_URL = 'http://127.0.0.1:1';
  process.env.ANTHROPIC_BASE_URL = 'https://untrusted.example';
  const calls = {};
  try {
    const result = await launchClaudeCode({
      serviceValue: 'routerlab',
      strategyValue: 'claude-gpt',
      token: 'claude-code-token-with-enough-length',
      noPrompt: true,
      claudeArgs: ['--print'],
    }, {
      detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
      fetchModelsFn: async (_token, options) => {
        calls.discovery = options;
        return { valid: true, models: ['gpt-6.2-astra', 'gpt-6-luna', 'gpt-6.2-sol', 'gpt-6.1-terra'] };
      },
      chooseStrategyFn: async () => 'claude-gpt',
      startLongRunningLlmProxyFn: async (options) => {
        calls.proxy = options;
        return {
          baseUrl: 'http://127.0.0.1:43123',
          gatewayToken: 'generated-local-token',
          server: {},
        };
      },
      runInteractiveCliFn: async (cliPath, args, options) => {
        calls.child = { cliPath, args, env: options.env };
      },
      stopLongRunningLlmProxyFn: async (proxy, options) => {
        calls.stop = { proxy, options };
      },
    });

    assert.deepEqual(result, { kind: 'launched' });
    assert.equal(calls.discovery.baseUrl, 'https://api.routerlab.ch');
    assert.equal(calls.proxy.targetBaseUrl, 'https://api.routerlab.ch');
    assert.equal(calls.proxy.upstreamAuth, 'anthropic');
    assert.deepEqual(calls.proxy.allowedModels, ['gpt-6.2-astra', 'gpt-6-luna', 'gpt-6.2-sol', 'gpt-6.1-terra']);
    assert.equal(calls.child.env.ANTHROPIC_BASE_URL, 'http://127.0.0.1:43123');
    assert.equal(calls.child.env.ANTHROPIC_AUTH_TOKEN, 'generated-local-token');
    assert.equal(calls.child.env.CLAUDE_CODE_PROVIDER_MANAGED_BY_HOST, '1');
    assert.equal(calls.child.env.ANTHROPIC_DEFAULT_FABLE_MODEL, 'gpt-6.2-astra');
    assert.equal(calls.child.env.ANTHROPIC_DEFAULT_OPUS_MODEL, 'gpt-6.2-sol');
    assert.equal(calls.child.env.ANTHROPIC_DEFAULT_SONNET_MODEL, 'gpt-6.1-terra');
    assert.equal(calls.child.env.ANTHROPIC_DEFAULT_HAIKU_MODEL, 'gpt-6-luna');
    assert.equal(calls.child.env.CLAUDE_CODE_SUBAGENT_MODEL, 'gpt-6-luna');
    assert.deepEqual(calls.child.args, ['--print']);
    assert.deepEqual(calls.stop.options, { graceMs: 2000 });
  } finally {
    if (previousRouterlabBaseUrl === undefined) delete process.env.ROUTERLAB_BASE_URL;
    else process.env.ROUTERLAB_BASE_URL = previousRouterlabBaseUrl;
    if (previousAnthropicBaseUrl === undefined) delete process.env.ANTHROPIC_BASE_URL;
    else process.env.ANTHROPIC_BASE_URL = previousAnthropicBaseUrl;
  }
});

test('Claude Code refuses unsupported versions before resolving tokens or using the network', async () => {
  const calls = [];
  await assert.rejects(
    () => launchClaudeCode({
      serviceValue: 'routerlab',
      noPrompt: true,
      claudeArgs: [],
    }, {
      detectClaudeCodeFn: () => ({
        installed: true,
        cliPath: 'old-claude',
        version: '2.1.219',
        versionSupported: false,
      }),
      resolveTokenWithSourceFn: async () => {
        calls.push('token');
        return { token: 'should-not-be-read' };
      },
      fetchModelsFn: async () => {
        calls.push('discovery');
        return { valid: true, models: [] };
      },
    }),
    (error) => error.code === 'unsupported_claude_version' && /2\.1\.220/.test(error.message),
  );
  assert.deepEqual(calls, []);
});

test('every Claude Code model discovery failure is fail-closed before proxy and child startup', async () => {
  const failures = [
    { reason: 'redirect_not_allowed', status: 302, message: 'redirect refused' },
    { reason: 'timeout', message: 'timed out' },
    { reason: 'network_error', message: 'network unavailable' },
    { reason: 'invalid_response', message: 'invalid JSON' },
    { reason: 'server_error', status: 503, message: 'service unavailable' },
    { reason: 'models_unavailable', message: 'empty catalog' },
  ];
  for (const failure of failures) {
    let proxyStarts = 0;
    let childStarts = 0;
    await assert.rejects(
      () => launchClaudeCode({
        serviceValue: 'routerlab',
        strategyValue: 'default',
        token: 'discovery-token-with-enough-length',
        noPrompt: true,
        claudeArgs: [],
      }, {
        detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
        fetchModelsFn: async () => ({ valid: false, ...failure }),
        startLongRunningLlmProxyFn: async () => {
          proxyStarts += 1;
        },
        runInteractiveCliFn: async () => {
          childStarts += 1;
        },
      }),
      (error) => error.code === 'model_discovery_failed',
    );
    assert.equal(proxyStarts, 0, failure.reason);
    assert.equal(childStarts, 0, failure.reason);
  }
});

test('Claude Code rejects a verified catalog with no authorized model', async () => {
  let proxyStarts = 0;
  await assert.rejects(
    () => launchClaudeCode({
      serviceValue: 'llm',
      strategyValue: 'claude',
      token: 'catalog-token-with-enough-length',
      noPrompt: true,
      claudeArgs: [],
    }, {
      detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
      fetchModelsFn: async () => ({ valid: true, models: ['unapproved-model'] }),
      startLongRunningLlmProxyFn: async () => {
        proxyStarts += 1;
      },
    }),
    (error) => error.code === 'no_authorized_models' && !error.message.includes('catalog-token'),
  );
  assert.equal(proxyStarts, 0);
});

test('Claude Code launches the four-model RouterLab LLM Divers strategy', async () => {
  const calls = {};
  await launchClaudeCode({
    serviceValue: 'llm',
    strategyValue: 'divers',
    token: 'llm-subagent-token-with-enough-length',
    noPrompt: true,
    claudeArgs: ['--print'],
  }, {
    detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
    fetchModelsFn: async () => ({
      valid: true,
      models: ['deepseek-v4.1-flash', 'gemini-3.8-flash', 'glm-5.3', 'glm-5.3-flash', 'claude-haiku-4-5'],
    }),
    chooseStrategyFn: async () => 'divers',
    startLongRunningLlmProxyFn: async (options) => {
      calls.proxy = options;
      return {
        baseUrl: 'http://127.0.0.1:43123',
        gatewayToken: 'generated-local-token',
        server: {},
      };
    },
    runInteractiveCliFn: async (_cliPath, _args, options) => {
      calls.env = options.env;
    },
    stopLongRunningLlmProxyFn: async () => {},
  });

  assert.deepEqual(calls.proxy.allowedModels, ['deepseek-v4.1-flash', 'gemini-3.8-flash', 'glm-5.3', 'glm-5.3-flash', 'claude-haiku-4-5']);
  assert.equal(calls.env.ANTHROPIC_DEFAULT_FABLE_MODEL, 'deepseek-v4.1-flash');
  assert.equal(calls.env.ANTHROPIC_DEFAULT_OPUS_MODEL, 'glm-5.3-flash');
  assert.equal(calls.env.ANTHROPIC_DEFAULT_SONNET_MODEL, 'glm-5.3');
  assert.equal(calls.env.ANTHROPIC_DEFAULT_HAIKU_MODEL, 'gemini-3.8-flash');
  assert.equal(calls.env.CLAUDE_CODE_SUBAGENT_MODEL, 'claude-haiku-4-5');
});

test('Claude Code launches RouterLab with a supported selected subagent model', async () => {
  const calls = {};
  await launchClaudeCode({
    serviceValue: 'routerlab',
    strategyValue: 'default',
    subagentModel: 'gpt-6-luna',
    token: 'routerlab-subagent-token-with-enough-length',
    noPrompt: true,
    claudeArgs: ['--print'],
  }, {
    detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
    fetchModelsFn: async () => ({
      valid: true,
      models: ['gpt-6-luna'],
    }),
    chooseStrategyFn: async () => 'default',
    startLongRunningLlmProxyFn: async (options) => {
      calls.proxy = options;
      return {
        baseUrl: 'http://127.0.0.1:43123',
        gatewayToken: 'generated-local-token',
        server: {},
      };
    },
    runInteractiveCliFn: async (_cliPath, _args, options) => {
      calls.env = options.env;
    },
    stopLongRunningLlmProxyFn: async () => {},
  });

  assert.deepEqual(calls.proxy.allowedModels, ['gpt-6-luna']);
  assert.equal(calls.env.CLAUDE_CODE_SUBAGENT_MODEL, 'gpt-6-luna');
});

test('Claude Code preserves a child failure when proxy cleanup also fails', async () => {
  const childError = new Error('child startup failed');
  const cleanupError = new Error('proxy cleanup failed');
  let stops = 0;
  await assert.rejects(
    () => launchClaudeCode({
      serviceValue: 'routerlab',
      strategyValue: 'claude-gpt',
      token: 'lifecycle-token-with-enough-length',
      noPrompt: true,
      claudeArgs: [],
    }, {
      detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
      fetchModelsFn: async () => ({
        valid: true,
        models: ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna'],
      }),
      startLongRunningLlmProxyFn: async () => ({
        baseUrl: 'http://127.0.0.1:43123',
        gatewayToken: 'local-gateway-token',
        server: {},
      }),
      runInteractiveCliFn: async () => {
        throw childError;
      },
      stopLongRunningLlmProxyFn: async () => {
        stops += 1;
        throw cleanupError;
      },
    }),
    (error) => error === childError && error.cleanupError === cleanupError,
  );
  assert.equal(stops, 1);
});

test('Claude Code preserves a successful launch when proxy cleanup fails', async () => {
  const errors = [];
  const originalError = console.error;
  console.error = (...args) => errors.push(args.map(String).join(' '));
  try {
    const result = await launchClaudeCode({
      serviceValue: 'routerlab',
      strategyValue: 'claude-gpt',
      token: 'lifecycle-token-with-enough-length',
      noPrompt: true,
      claudeArgs: [],
    }, {
      detectClaudeCodeFn: () => SUPPORTED_CLAUDE,
      fetchModelsFn: async () => ({
        valid: true,
        models: ['gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna'],
      }),
      chooseStrategyFn: async () => 'claude-gpt',
      startLongRunningLlmProxyFn: async () => ({
        baseUrl: 'http://127.0.0.1:43123',
        gatewayToken: 'local-gateway-token',
        server: {},
      }),
      runInteractiveCliFn: async () => {},
      stopLongRunningLlmProxyFn: async () => { throw new Error('proxy cleanup failed'); },
    });
    assert.equal(result.kind, 'launched');
  } finally {
    console.error = originalError;
  }
  assert.match(errors.join('\n'), /proxy cleanup failed/);
});
