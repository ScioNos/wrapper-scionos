import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { parseTOML, getStaticTOMLValue } from 'toml-eslint-parser';
import { detectCodexCli, MINIMUM_CODEX_VERSION } from '../platform/detect.js';
import { runInteractiveCli } from '../platform/process.js';
import { removeTemporaryDirectorySync } from '../platform/temp-directory.js';
import { codexModelDisplayName } from '../routerlab/strategy-models.js';
import { OPENAI_GPT_MODELS, OPEN_SOURCE_MODELS, ROUTERLAB_GPT_SOL_MODEL, TRIAL_MODELS } from '../routerlab/strategies.js';

export { codexModelDisplayName };

// Model groups exposed by the RouterLab Codex launcher.
export const CODEX_ROUTERLAB_MODEL_GROUPS = [
  {
    value: 'claude-gpt',
    name: 'OpenAI GPT-6',
    description: '',
    defaultModel: ROUTERLAB_GPT_SOL_MODEL,
    models: [...OPENAI_GPT_MODELS],
  },
  {
    value: 'open-source',
    name: 'Open Source',
    description: '',
    defaultModel: 'deepseek-v4.1-flash-1017',
    models: [...OPEN_SOURCE_MODELS],
  },
  {
    value: 'trial',
    name: 'Trial',
    description: '',
    defaultModel: 'deepseek-v4.1-flash-trial',
    models: [...TRIAL_MODELS],
  },
];

// Model whitelist by service
export const CODEX_ALLOWED_MODELS = {
  routerlab: CODEX_ROUTERLAB_MODEL_GROUPS.flatMap(({ models }) => models),
  llm: [
    'gpt-5.6-sol',
    'gpt-6.3-astra',
    'gpt-5.6-terra',
    'gpt-5.6-luna',
    'gemini-3.8-flash',
    'deepseek-v4.1-flash',
    'glm-5.3',
    'glm-5.3-flash',
  ],
};

// Default model by service
export const DEFAULT_CODEX_MODEL = {
  routerlab: CODEX_ROUTERLAB_MODEL_GROUPS[0].defaultModel,
  llm: 'gpt-5.6-sol',
};

// Legacy exports for compatibility
export const CODEX_ROUTERLAB_MODELS = CODEX_ALLOWED_MODELS.routerlab;
export const CODEX_LLM_MODELS = CODEX_ALLOWED_MODELS.llm;
export const DEFAULT_CODEX_LLM_MODEL = DEFAULT_CODEX_MODEL.llm;

export const CODEX_MODEL_CATALOG_FILENAME = 'wrapper-scionos-model-catalog.json';
export const CODEX_CONFIG_BACKUP_FILENAME = 'config.toml.wrapper-scionos-backup';
const FALLBACK_CONTEXT_WINDOW = 128000;
const FALLBACK_BASE_INSTRUCTIONS = 'You are Codex, a coding agent. Follow the active system, developer, and user instructions.';
const FALLBACK_REASONING_LEVELS = [
  { effort: 'low', description: 'Fast responses with lighter reasoning' },
  { effort: 'medium', description: 'Balanced speed and reasoning depth' },
  { effort: 'high', description: 'Greater reasoning depth for complex tasks' },
];

const CODEX_MODEL_METADATA = {
  'gpt-6.3-astra': {
    displayName: 'GPT 6.3 Astra',
    description: 'GPT 6.3 Astra',
  },
  'deepseek-v4.1-flash': {
    displayName: 'DeepSeek V4.1 Flash',
    description: 'DeepSeek V4.1 Flash',
  },
  'deepseek-v4.1-flash-1017': {
    displayName: 'DeepSeek V4.1 Flash',
    description: 'DeepSeek V4.1 Flash',
  },
  'glm-5.3': {
    displayName: 'GLM 5.3',
    description: 'GLM 5.3',
  },
  'glm-5.3-flash': {
    displayName: 'GLM 5.3 Flash',
    description: 'GLM 5.3 Flash',
  },
  'qwen3.8-max': {
    displayName: 'Qwen 3.8 Max',
    description: 'Qwen 3.8 Max',
  },
  'gemini-3.8-flash': {
    displayName: 'Gemini 3.8 Flash',
    description: 'Gemini 3.8 Flash',
  },
};
export function assertCodexCliAvailable() {
  const codex = detectCodexCli();
  if (!codex.installed) {
    throw new Error('Codex CLI not found. Install the official Codex CLI first.');
  }
  if (!codex.versionSupported) {
    throw new Error('Codex CLI ' + MINIMUM_CODEX_VERSION + ' or newer is required (detected: ' + (codex.version ?? 'unknown') + ').');
  }
  return codex;
}


export async function launchCodex({
  apiKey = null,
  codexArgs = [],
  codex = null,
  updateProcessExitCode = true,
  onSpawn = null,
  signal = null,
} = {}) {
  signal?.throwIfAborted();
  const resolvedCodex = codex ?? assertCodexCliAvailable();
  return runInteractiveCli(resolvedCodex.cliPath, codexArgs, {
    env: {
      ...process.env,
      ...(apiKey ? buildCodexAuth(apiKey) : {}),
    },
    updateProcessExitCode,
    ...(signal ? { signal } : {}),
    ...(onSpawn ? { onSpawn } : {}),
  });
}


export function getCodexPaths(env = process.env) {
  const configDir = env.CODEX_HOME || path.join(os.homedir(), '.codex');
  return {
    configDir,
    authPath: path.join(configDir, 'auth.json'),
    configPath: path.join(configDir, 'config.toml'),
    backupPath: path.join(configDir, CODEX_CONFIG_BACKUP_FILENAME),
    modelsCachePath: path.join(configDir, 'models_cache.json'),
    modelCatalogPath: path.join(configDir, CODEX_MODEL_CATALOG_FILENAME),
  };
}


export function buildCodexThirdPartyConfig({
  providerName = 'routerlab',
  baseUrl,
  model = DEFAULT_CODEX_MODEL.routerlab,
}) {
  const q = (value) => JSON.stringify(value);
  return [
    'model_provider = "custom"',
    `model = ${q(model)}`,
    '',
    '[model_providers.custom]',
    `name = ${q(providerName)}`,
    `base_url = ${q(baseUrl)}`,
    'wire_api = "responses"',
    'env_key = "OPENAI_API_KEY"',
  ].join('\n');
}

export function buildCodexRuntimeArgs({
  providerName = 'routerlab',
  baseUrl,
  model = DEFAULT_CODEX_MODEL.routerlab,
  modelCatalogPath = null,
} = {}) {
  const q = (value) => JSON.stringify(value);
  const overrides = [
    `model_provider=${q('custom')}`,
    `model=${q(model)}`,
    ...(modelCatalogPath ? [`model_catalog_json=${q(modelCatalogPath)}`] : []),
    `model_providers.custom.name=${q(providerName)}`,
    `model_providers.custom.base_url=${q(baseUrl)}`,
    `model_providers.custom.wire_api=${q('responses')}`,
    `model_providers.custom.env_key=${q('OPENAI_API_KEY')}`,
  ];

  return overrides.flatMap((override) => ['-c', override]);
}

export function codexModelsForService(serviceValue = 'routerlab') {
  return CODEX_ALLOWED_MODELS[serviceValue] || CODEX_ALLOWED_MODELS.routerlab;
}

export function defaultCodexModelForService(serviceValue = 'routerlab') {
  return DEFAULT_CODEX_MODEL[serviceValue] || DEFAULT_CODEX_MODEL.routerlab;
}

export function buildCodexAuth(apiKey = '') {
  return { OPENAI_API_KEY: apiKey };
}

export function buildCodexModelCatalog({
  models = CODEX_ALLOWED_MODELS.routerlab,
  modelMetadata = [],
} = {}) {
  const metadataById = new Map(modelMetadata.map((entry) => [entry.id, entry]));

  return {
    models: models.map((model, index) => {
      const metadata = { ...(CODEX_MODEL_METADATA[model] ?? {}), ...(metadataById.get(model) ?? {}) };
      const contextWindow = metadata.contextWindow ?? FALLBACK_CONTEXT_WINDOW;
      const inputModalities = Array.isArray(metadata.inputModalities) && metadata.inputModalities.length > 0
        ? metadata.inputModalities
        : ['text'];
      const displayName = metadata.displayName ?? codexModelDisplayName(model);

      return {
        slug: model,
        display_name: displayName,
        description: metadata.description ?? displayName,
        default_reasoning_level: metadata.defaultReasoningLevel ?? 'medium',
        supported_reasoning_levels: metadata.supportedReasoningLevels ?? FALLBACK_REASONING_LEVELS,
        shell_type: 'shell_command',
        visibility: 'list',
        supported_in_api: true,
        priority: 1000 + index,
        additional_speed_tiers: [],
        service_tiers: [],
        default_service_tier: null,
        availability_nux: null,
        upgrade: null,
        base_instructions: metadata.baseInstructions ?? FALLBACK_BASE_INSTRUCTIONS,
        default_reasoning_summary: 'none',
        supports_reasoning_summaries: metadata.supportsReasoningSummaries === true,
        support_verbosity: false,
        default_verbosity: null,
        truncation_policy: { mode: 'bytes', limit: 10000 },
        supports_parallel_tool_calls: metadata.supportsParallelToolCalls === true,
        supports_image_detail_original: inputModalities.includes('image'),
        context_window: contextWindow,
        max_context_window: contextWindow,
        effective_context_window_percent: 95,
        experimental_supported_tools: [],
        input_modalities: inputModalities,
        supports_search_tool: metadata.supportsSearch === true,
      };
    }),
  };
}

export function writeCodexRuntimeModelCatalog({
  models = CODEX_ALLOWED_MODELS.routerlab,
  modelMetadata = [],
  tmpDir = os.tmpdir(),
} = {}) {
  const catalogDir = fs.mkdtempSync(path.join(tmpDir, 'wrapper-scionos-codex-'));
  const catalogPath = path.join(catalogDir, CODEX_MODEL_CATALOG_FILENAME);
  try {
    fs.writeFileSync(
      catalogPath,
      `${JSON.stringify(buildCodexModelCatalog({ models, modelMetadata }), null, 2)}\n`,
      { encoding: 'utf8', mode: 0o600 },
    );
  } catch (error) {
    try {
      removeTemporaryDirectorySync(catalogDir, tmpDir);
    } catch (cleanupError) {
      error.cleanupError = cleanupError;
    }
    throw error;
  }
  return { path: catalogPath, directory: catalogDir };
}

export function cleanupCodexRuntimeModelCatalog(catalog) {
  if (!catalog?.path || !catalog?.directory) return;
  fs.rmSync(catalog.path, { force: true });
  try {
    fs.rmdirSync(catalog.directory);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTEMPTY') throw error;
  }
}

function resolveCodexPaths(paths) {
  const defaults = getCodexPaths();
  const configPath = paths.configPath ?? defaults.configPath;
  return {
    ...defaults,
    ...paths,
    backupPath: paths.backupPath ?? path.join(path.dirname(configPath), CODEX_CONFIG_BACKUP_FILENAME),
  };
}

function isWrapperCodexConfig(config) {
  return Boolean(config
    && /model_provider\s*=\s*["']custom["']/.test(config)
    && /\[model_providers\.custom\]/.test(config)
    && hasRouterlabEndpoint(config));
}

function hasRouterlabEndpoint(config) {
  return Boolean(config && /^\s*base_url\s*=\s*["']https:\/\/(?:api|llm-api)\.routerlab\.ch\/v1\/?["']\s*(?:#.*)?$/m.test(config));
}

function isRestorableLegacyConfig(config, paths) {
  if (!isWrapperCodexConfig(config)) return false;
  try {
    const value = getStaticTOMLValue(parseTOML(config, { tomlVersion: '1.0.0' }));
    const provider = value.model_providers?.custom;
    if (typeof value.model !== 'string' || typeof provider?.name !== 'string') return false;
    if (Object.hasOwn(value, 'model_catalog_json')) {
      if (typeof value.model_catalog_json !== 'string'
        || path.resolve(value.model_catalog_json) !== path.resolve(paths.modelCatalogPath)) return false;
      delete value.model_catalog_json;
    }
    const expected = getStaticTOMLValue(parseTOML(buildCodexThirdPartyConfig({
      providerName: provider.name, baseUrl: provider.base_url, model: value.model,
    }), { tomlVersion: '1.0.0' }));
    return isDeepStrictEqual(value, expected);
  } catch { return false; }
}


function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8').trimEnd();
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

function writeTextAtomic(filePath, value, { expected } = {}) {
  const tmp = `${filePath}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(tmp, value, { encoding: 'utf8', mode: 0o600, flag: 'wx', flush: true });
    if (expected !== undefined && readText(filePath) !== expected) {
      throw Object.assign(new Error('Codex configuration changed before restoration; the legacy backup was preserved.'), { code: 'config_conflict' });
    }
    fs.renameSync(tmp, filePath);
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

// Legacy functions for compatibility
export function buildCodexConfigPreview({
  providerName = 'routerlab',
  baseUrl,
  model = DEFAULT_CODEX_MODEL.routerlab,
  paths = getCodexPaths(),
} = {}) {
  const resolvedPaths = resolveCodexPaths(paths);
  const config = buildCodexThirdPartyConfig({
    providerName,
    baseUrl,
    model,
  });
  const previousConfig = readText(resolvedPaths.configPath);
  const changed = previousConfig !== config;
  const backupExists = fs.existsSync(resolvedPaths.backupPath);
  const backupCreated = Boolean(previousConfig && !backupExists && changed);
  return {
    dryRun: true,
    changed,
    paths: resolvedPaths,
    config,
    backupExists,
    backupCreated,
    authPreserved: true,
  };
}

export function applyCodexConfig(options = {}) {
  return buildCodexConfigPreview(options);
}

export function restoreCodexConfig({ paths = getCodexPaths(), dryRun = true } = {}) {
  const resolvedPaths = resolveCodexPaths(paths);
  const currentConfig = readText(resolvedPaths.configPath);
  const backupConfig = readText(resolvedPaths.backupPath);
  const wrapperConfig = isWrapperCodexConfig(currentConfig);
  const catalogExists = fs.existsSync(resolvedPaths.modelCatalogPath);
  const backupExists = backupConfig !== null;
  const restoreConflict = backupExists && currentConfig !== null && !isRestorableLegacyConfig(currentConfig, resolvedPaths);
  const manualCleanupRequired = restoreConflict || Boolean(wrapperConfig && !backupExists);

  if (dryRun) {
    return {
      dryRun: true,
      paths: resolvedPaths,
      canRestore: !restoreConflict && Boolean(backupExists || catalogExists),
      restoreConflict,
      backupExists,
      wrapperConfig,
      modelCatalogExists: catalogExists,
      manualCleanupRequired,
      authPreserved: true,
    };
  }

  if (restoreConflict) {
    throw Object.assign(new Error('The current Codex configuration contains personal or unrecognized settings. No files were changed. Compare it with the legacy backup and restore manually.'), { code: 'config_conflict' });
  }
  let preservedConfigPath;
  if (backupExists) {
    if (currentConfig !== null) {
      preservedConfigPath = `${resolvedPaths.configPath}.wrapper-scionos-before-restore-${randomUUID()}.toml`;
      fs.writeFileSync(preservedConfigPath, fs.readFileSync(resolvedPaths.configPath), { mode: 0o600, flag: 'wx', flush: true });
      if (readText(resolvedPaths.configPath) !== currentConfig) {
        throw Object.assign(new Error('Codex configuration changed before restoration; the legacy backup was preserved.'), { code: 'config_conflict' });
      }
    }
    writeTextAtomic(resolvedPaths.configPath, `${backupConfig}\n`, { expected: currentConfig });
    fs.rmSync(resolvedPaths.backupPath, { force: true });
  }

  if (catalogExists) {
    fs.rmSync(resolvedPaths.modelCatalogPath, { force: true });
  }

  return {
    dryRun: false,
    paths: resolvedPaths,
    restoredFromBackup: backupExists,
    ...(preservedConfigPath ? { preservedConfigPath } : {}),
    removedWrapperConfig: Boolean(wrapperConfig && backupExists),
    removedModelCatalog: catalogExists,
    preservedConfig: Boolean(currentConfig && !backupExists),
    manualCleanupRequired,
    authPreserved: true,
  };
}



export function readCodexStatus(paths = getCodexPaths()) {
  const resolvedPaths = resolveCodexPaths(paths);
  const config = readText(resolvedPaths.configPath);
  const backupExists = fs.existsSync(resolvedPaths.backupPath);
  const wrapperConfig = isWrapperCodexConfig(config);
  const restoreConflict = backupExists && config !== null && !isRestorableLegacyConfig(config, resolvedPaths);
  return {
    paths: resolvedPaths,
    configExists: fs.existsSync(resolvedPaths.configPath),
    backupExists,
    authExists: fs.existsSync(resolvedPaths.authPath),
    modelCatalogExists: fs.existsSync(resolvedPaths.modelCatalogPath),
    wrapperConfig,
    restoreConflict,
    routerlabEndpoint: hasRouterlabEndpoint(config),
    manualCleanupRequired: restoreConflict || Boolean(wrapperConfig && !backupExists),
  };
}
