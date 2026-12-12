import {
  AWS_HAIKU_MODEL_ID,
  KIMI_K31_PRO_MODEL,
  LEGACY_AWS_HAIKU_MODEL_ID,
  ROUTERLAB_GPT_ASTRA_MODEL,
  ROUTERLAB_GPT_SOL_MODEL,
  getClaudeCodeStrategyEnvironment,
  getRequiredModels,
  getServiceStrategies,
  getStrategyEnvironment,
} from './strategies.js';

export const STRATEGY_MODEL_KEYS = [
  ['fable', 'ANTHROPIC_DEFAULT_FABLE_MODEL'],
  ['haiku', 'ANTHROPIC_DEFAULT_HAIKU_MODEL'],
  ['sonnet', 'ANTHROPIC_DEFAULT_SONNET_MODEL'],
  ['opus', 'ANTHROPIC_DEFAULT_OPUS_MODEL'],
  ['subagent', 'CLAUDE_CODE_SUBAGENT_MODEL'],
];

export const DESKTOP_MAPPING_STRATEGIES = {
  routerlab: [
    'default',
    'aws',
    'claude-gpt',
    'open-source',
  ],
  llm: [
    'claude',
    'claude-gpt',
    'divers',
  ],
};

const MODEL_FAMILY_LABELS = Object.freeze({
  default: 'Claude',
  aws: 'AWS Claude',
  claude: 'Claude',
  'claude-gpt': 'OpenAI GPT',
  'open-source': 'Open Source',
  divers: 'Divers',
});

const DEFAULT_NATIVE_STRATEGY_MODELS = [
  { role: 'fable', model: 'claude-fable-5-1' },
  { role: 'opus', model: 'claude-opus-5-5' },
  { role: 'sonnet', model: 'claude-sonnet-5-5' },
  { role: 'haiku', model: 'claude-haiku-5-5' },
];

const DESKTOP_ROUTE_PREFIX_BY_ROLE = {
  fable: 'claude-fable-5',
  haiku: 'claude-haiku-4-5',
  sonnet: 'claude-sonnet-4-6',
  opus: 'claude-opus-4-8',
};

export const MODEL_ROUTE_METADATA = {
  [ROUTERLAB_GPT_ASTRA_MODEL]: {
    desktopRouteId: 'claude-6.3-astra',
    label: ROUTERLAB_GPT_ASTRA_MODEL,
    codexModel: ROUTERLAB_GPT_ASTRA_MODEL,
    codexDisplayName: 'GPT 6.3 Astra',
  },
  'gpt-6.2-astra': {
    desktopRouteId: 'claude-6.2-astra',
    label: 'gpt-6.2-astra',
    codexModel: 'gpt-6.2-astra',
    codexDisplayName: 'GPT 6.2 Astra',
  },
  [ROUTERLAB_GPT_SOL_MODEL]: {
    desktopRouteId: 'claude-6.2-sol',
    label: ROUTERLAB_GPT_SOL_MODEL,
    codexModel: ROUTERLAB_GPT_SOL_MODEL,
    codexDisplayName: 'GPT 6.2 Sol',
  },
  'gpt-6-astra': {
    desktopRouteId: 'claude-6-astra',
    label: 'gpt-6-astra',
    codexModel: 'gpt-6-astra',
    codexDisplayName: 'GPT 6 Astra',
  },
  'gpt-6.1-sol': {
    desktopRouteId: 'claude-6.1-sol',
    label: 'gpt-6.1-sol',
    codexModel: 'gpt-6.1-sol',
    codexDisplayName: 'GPT 6.1 Sol',
  },
  'gpt-6.1-terra': {
    desktopRouteId: 'claude-6.1-terra',
    label: 'gpt-6.1-terra',
    codexModel: 'gpt-6.1-terra',
    codexDisplayName: 'GPT 6.1 Terra',
  },
  'gpt-6-luna': {
    desktopRouteId: 'claude-6-luna',
    label: 'gpt-6-luna',
    codexModel: 'gpt-6-luna',
    codexDisplayName: 'GPT 6 Luna',
  },
  'claude-fable-5-1': {
    desktopRouteId: 'claude-fable-5-1',
    label: 'claude-fable-5-1',
  },
  'claude-fable-5': {
    desktopRouteId: 'claude-fable-5',
    label: 'claude-fable-5',
  },
  'claude-opus-5': {
    desktopRouteId: 'claude-opus-5',
    label: 'claude-opus-5',
  },
  'claude-opus-5-5': {
    desktopRouteId: 'claude-opus-5-5',
    label: 'claude-opus-5-5',
  },
  'claude-sonnet-5': {
    desktopRouteId: 'claude-sonnet-5',
    label: 'claude-sonnet-5',
  },
  'claude-sonnet-5-5': {
    desktopRouteId: 'claude-sonnet-5-5',
    label: 'claude-sonnet-5-5',
  },
  'claude-haiku-5-5': {
    desktopRouteId: 'claude-haiku-5-5',
    label: 'claude-haiku-5-5',
    supports1m: true,
  },
  'claude-haiku-4-5-20251001': {
    desktopRouteId: 'claude-haiku-4-5',
    label: 'claude-haiku-4-5',
    supports1m: false,
  },
  'claude-haiku-4-5': {
    desktopRouteId: 'claude-haiku-4-5',
    label: 'claude-haiku-4-5',
    supports1m: false,
  },
  'claude-sonnet-4-6': {
    desktopRouteId: 'claude-sonnet-4-6',
    label: 'claude-sonnet-4-6',
  },
  'claude-opus-4-8': {
    desktopRouteId: 'claude-opus-4-8',
    label: 'claude-opus-4-8',
  },
  'claude-opus-4-7': {
    desktopRouteId: 'claude-opus-4-8',
    label: 'claude-opus-4-8',
  },
  [AWS_HAIKU_MODEL_ID]: {
    desktopRouteId: AWS_HAIKU_MODEL_ID,
    label: AWS_HAIKU_MODEL_ID,
    supports1m: false,
  },
  [LEGACY_AWS_HAIKU_MODEL_ID]: {
    desktopRouteId: LEGACY_AWS_HAIKU_MODEL_ID,
    label: LEGACY_AWS_HAIKU_MODEL_ID,
    supports1m: false,
  },
  'aws-claude-haiku-4-5-20251001': {
    desktopRouteId: 'aws-claude-haiku-4-5',
    label: 'aws-claude-haiku-4-5',
    supports1m: false,
  },
  'aws-claude-haiku-4-5': {
    desktopRouteId: 'aws-claude-haiku-4-5',
    label: 'aws-claude-haiku-4-5',
    supports1m: false,
  },
  'aws-claude-sonnet-4-6': {
    desktopRouteId: 'aws-claude-sonnet-4-6',
    label: 'aws-claude-sonnet-4-6',
  },
  'aws-claude-opus-4-8': {
    desktopRouteId: 'aws-claude-opus-4-8',
    label: 'aws-claude-opus-4-8',
  },
  'aws-claude-sonnet-5-5': {
    desktopRouteId: 'aws-claude-sonnet-5-5',
    label: 'aws-claude-sonnet-5-5',
  },
  'aws-claude-opus-5-5': {
    desktopRouteId: 'aws-claude-opus-5-5',
    label: 'aws-claude-opus-5-5',
  },
  'claude-gpt-5.5': {
    desktopRouteId: 'claude-5.5',
    label: 'gpt-5.5',
    codexModel: 'gpt-5.5',
    codexDisplayName: 'GPT 5.5',
  },
  'gpt-5.5': {
    desktopRouteId: 'claude-5.5',
    label: 'gpt-5.5',
    codexModel: 'gpt-5.5',
    codexDisplayName: 'GPT 5.5',
  },
  'claude-gpt-5.4': {
    desktopRouteId: 'claude-5.4',
    label: 'gpt-5.4',
    codexModel: 'gpt-5.4',
    codexDisplayName: 'GPT 5.4',
  },
  'gpt-5.4': {
    desktopRouteId: 'claude-5.4',
    label: 'gpt-5.4',
    codexModel: 'gpt-5.4',
    codexDisplayName: 'GPT 5.4',
  },
  'claude-gpt-5.4-mini': {
    desktopRouteId: 'claude-5.4-mini',
    label: 'gpt-5.4-mini',
    codexModel: 'gpt-5.4-mini',
    codexDisplayName: 'GPT 5.4 mini',
    supports1m: false,
  },
  'gpt-5.4-mini': {
    desktopRouteId: 'claude-5.4-mini',
    label: 'gpt-5.4-mini',
    codexModel: 'gpt-5.4-mini',
    codexDisplayName: 'GPT 5.4 mini',
    supports1m: false,
  },
  'gpt-5.6-sol': {
    desktopRouteId: 'claude-5.6-sol',
    label: 'gpt-5.6-sol',
    codexModel: 'gpt-5.6-sol',
    codexDisplayName: 'GPT 5.6 Sol',
  },  'gpt-5.6-sol-pro': {
    desktopRouteId: 'claude-5.6-sol-pro',
    label: 'gpt-5.6-sol-pro',
    codexModel: 'gpt-5.6-sol-pro',
    codexDisplayName: 'GPT 5.6 Sol Pro',
  },
  'gpt-5.6-terra': {
    desktopRouteId: 'claude-5.6-terra',
    label: 'gpt-5.6-terra',
    codexModel: 'gpt-5.6-terra',
    codexDisplayName: 'GPT 5.6 Terra',
  },  'gpt-5.6-terra-pro': {
    desktopRouteId: 'claude-5.6-terra-pro',
    label: 'gpt-5.6-terra-pro',
    codexModel: 'gpt-5.6-terra-pro',
    codexDisplayName: 'GPT 5.6 Terra Pro',
  },
  'gpt-5.6-luna': {
    desktopRouteId: 'claude-5.6-luna',
    label: 'gpt-5.6-luna',
    codexModel: 'gpt-5.6-luna',
    codexDisplayName: 'GPT 5.6 Luna',
  },
  'claude-deepseek-v4-pro': {
    desktopRouteId: 'claude-deev4-pro',
    label: 'deepseek-v4-pro',
    codexModel: 'deepseek-v4-pro',
    codexDisplayName: 'DeepSeek V4 Pro',
  },
  'deepseek-v4-pro': {
    desktopRouteId: 'claude-deev4-pro',
    label: 'deepseek-v4-pro',
    codexModel: 'deepseek-v4-pro',
    codexDisplayName: 'DeepSeek V4 Pro',
  },
  'claude-deepseek-v4-flash': {
    desktopRouteId: 'claude-deev4-flash',
    label: 'deepseek-v4-flash',
    codexModel: 'deepseek-v4-flash',
    codexDisplayName: 'DeepSeek V4 Flash',
  },
  'deepseek-v4-flash': {
    desktopRouteId: 'claude-deev4-flash',
    label: 'deepseek-v4-flash',
    codexModel: 'deepseek-v4-flash',
    codexDisplayName: 'DeepSeek V4 Flash',
  },
  'claude-MiniMax-M3': {
    desktopRouteId: 'claude-max-m3',
    label: 'MiniMax-M3',
    codexModel: 'MiniMax-M3',
    codexDisplayName: 'MiniMax M3',
  },
  'MiniMax-M3': {
    desktopRouteId: 'claude-max-m3',
    label: 'MiniMax-M3',
    codexModel: 'MiniMax-M3',
    codexDisplayName: 'MiniMax M3',
  },
  'minimax-m3': {
    desktopRouteId: 'claude-max-m3',
    label: 'minimax-m3',
    codexModel: 'minimax-m3',
    codexDisplayName: 'MiniMax M3',
  },
  'claude-qwen3.7-max': {
    desktopRouteId: 'claude-wen3.7-max',
    label: 'qwen3.7-max',
    codexModel: 'qwen3.7-max',
    codexDisplayName: 'Qwen 3.7 Max',
  },
  'qwen3.7-max': {
    desktopRouteId: 'claude-wen3.7-max',
    label: 'qwen3.7-max',
    codexModel: 'qwen3.7-max',
    codexDisplayName: 'Qwen 3.7 Max',
  },
  'qwen3.8-max': {
    desktopRouteId: 'claude-wen3.8-max',
    label: 'qwen3.8-max',
    codexModel: 'qwen3.8-max',
    codexDisplayName: 'Qwen 3.8 Max',
  },
  'claude-qwen3.6-flash': {
    desktopRouteId: 'claude-wen3.6-flash',
    label: 'qwen3.6-flash',
    codexModel: 'qwen3.6-flash',
    codexDisplayName: 'Qwen 3.6 Flash',
  },
  'claude-kimi-k2.7-code': {
    desktopRouteId: 'claude-kim2.7-code',
    label: 'kimi-k2.7-code',
    codexModel: 'kimi-k2.7-code',
    codexDisplayName: 'Kimi K2.7 Code',
    supports1m: false,
  },
  'kimi-k2.7-code': {
    desktopRouteId: 'claude-kim2.7-code',
    label: 'kimi-k2.7-code',
    codexModel: 'kimi-k2.7-code',
    codexDisplayName: 'Kimi K2.7 Code',
    supports1m: false,
  },
  'kimi-k2.7': {
    desktopRouteId: 'claude-kim2.7',
    label: 'kimi-k2.7',
    codexModel: 'kimi-k2.7',
    codexDisplayName: 'Kimi K2.7',
    supports1m: false,
  },
  'kimi-k3': {
    desktopRouteId: 'claude-kim3',
    label: 'kimi-k3',
    codexModel: 'kimi-k3',
    codexDisplayName: 'Kimi K3',
    supports1m: true,
  },
  [KIMI_K31_PRO_MODEL]: {
    desktopRouteId: 'claude-kim3.1-pro',
    label: KIMI_K31_PRO_MODEL,
    codexModel: KIMI_K31_PRO_MODEL,
    codexDisplayName: 'Kimi K3.1 Pro',
    supports1m: true,
  },
  'deepseek-v4-pro-0813': {
    desktopRouteId: 'claude-deev4-pro-0813',
    label: 'deepseek-v4-pro-0813',
    codexModel: 'deepseek-v4-pro-0813',
    codexDisplayName: 'DeepSeek V4 Pro 0813',
  },
  'deepseek-v4-flash-0731': {
    desktopRouteId: 'claude-deev4-flash-0731',
    label: 'deepseek-v4-flash-0731',
    codexModel: 'deepseek-v4-flash-0731',
    codexDisplayName: 'DeepSeek V4 Flash 0731',
  },

  'claude-glm-5.1': {
    desktopRouteId: 'claude-lm5.1',
    label: 'glm-5.1',
    codexModel: 'glm-5.1',
    codexDisplayName: 'GLM 5.1',
    supports1m: false,
  },
  'claude-glm-5.2': {
    desktopRouteId: 'claude-lm5.2',
    label: 'glm-5.2',
    codexModel: 'glm-5.2',
    codexDisplayName: 'GLM 5.2',
    supports1m: false,
  },
  'glm-5.2': {
    desktopRouteId: 'claude-lm5.2',
    label: 'glm-5.2',
    codexModel: 'glm-5.2',
    codexDisplayName: 'GLM 5.2',
    supports1m: false,
  },
  'glm-5.3': {
    desktopRouteId: 'claude-lm5.3',
    label: 'glm-5.3',
    codexModel: 'glm-5.3',
    codexDisplayName: 'GLM 5.3',
    supports1m: false,
  },
  'glm-5.3-flash': {
    desktopRouteId: 'claude-lm5.3-flash',
    label: 'glm-5.3-flash',
    codexModel: 'glm-5.3-flash',
    codexDisplayName: 'GLM 5.3 Flash',
    supports1m: false,
  },
  'grok-4.6': {
    desktopRouteId: 'claude-rok4.6',
    label: 'grok-4.6',
    codexModel: 'grok-4.6',
    codexDisplayName: 'Grok 4.6',
  },
  'gemini-3.7-flash': {
    desktopRouteId: 'claude-gem3.7-flash',
    label: 'gemini-3.7-flash',
    codexModel: 'gemini-3.7-flash',
    codexDisplayName: 'Gemini 3.7 Flash',
  },
};

export const DESKTOP_MODEL_ORDER = [
  'claude-fable-5-1',
  'claude-fable-5',
  'claude-opus-5',
  'claude-opus-5-5',
  'claude-sonnet-5-5',
  'claude-haiku-5-5',
  'claude-sonnet-5',
  'claude-haiku-4-5',
  'claude-opus-4-8',
  'claude-sonnet-4-6',
  'aws-claude-opus-5-5',
  'aws-claude-sonnet-5-5',
  AWS_HAIKU_MODEL_ID,
  'aws-claude-haiku-4-5',
  'aws-claude-opus-4-8',
  'aws-claude-sonnet-4-6',
  'claude-6.3-astra',
  'claude-6.2-astra',
  'claude-6-astra',
  'claude-6.2-sol',
  'claude-6.1-sol',
  'claude-6.1-terra',
  'claude-6-luna',
  'claude-5.6-sol',
  'claude-5.6-terra',
  'claude-5.6-luna',
  'claude-5.5',
  'claude-5.4',
  'claude-5.4-mini',
  'claude-lm5.2',
  'claude-lm5.3',
  'claude-lm5.3-flash',
  'claude-wen3.8-max',
  'claude-gem3.7-flash',
  'claude-rok4.6',
  'claude-kim3',
  'claude-kim3.1-pro',
  'claude-max-m3',
  'claude-deev4-pro-0813',
  'claude-deev4-flash-0731',
  'claude-wen3.7-max',
  'claude-wen3.6-flash',
  'claude-deev4-pro',
  'claude-deev4-flash',
  'claude-kim2.7',
  'claude-kim2.7-code',
  'claude-lm5.1',
];

const CODEX_DISPLAY_NAMES = new Map([
  ...Object.values(MODEL_ROUTE_METADATA)
    .filter((entry) => entry.codexModel)
    .map((entry) => [entry.codexModel, entry.codexDisplayName ?? entry.label ?? entry.codexModel]),
  ['gpt-5.6-terra', 'GPT 5.6 Terra'],
  ['gpt-5.6-sol', 'GPT 5.6 Sol'],
  ['gpt-5.6-luna', 'GPT 5.6 Luna'],
  ['gpt-5.6-terra-pro', 'GPT 5.6 Terra Pro'],
  ['gpt-5.6-sol-pro', 'GPT 5.6 Sol Pro'],
  ['gpt-6-astra', 'GPT 6 Astra'],
  ['gpt-6-sol', 'GPT 6 Sol'],
  ['gpt-6-luna', 'GPT 6 Luna'],
  ['kimi-k3', 'Kimi K3'],
  ['grok-4.6', 'Grok 4.6'],
  ['gemini-3.7-flash', 'Gemini 3.7 Flash'],
  ['deepseek-v4.1-flash', 'DeepSeek V4.1 Flash'],
  ['deepseek-v4.1-flash-1017', 'DeepSeek V4.1 Flash'],
  ['glm-5.3', 'GLM 5.3'],
  ['glm-5.3-flash', 'GLM 5.3 Flash'],
  ['hy4-preview', 'HY4 Preview'],
  ['deepseek-v4-pro-0813', 'DeepSeek V4 Pro 0813'],
  ['minimax-m3', 'MiniMax M3'],
  ['deepseek-v4.1-trial', 'DeepSeek V4.1 Trial'],
  ['deepseek-v4.1-flash-trial', 'DeepSeek V4.1 Flash Trial'],
  ['gpt-6-luna-trial', 'GPT 6 Luna Trial'],
  ['qwen3.8-flash-trial', 'Qwen 3.8 Flash Trial'],
  ['gemini-3.8-flash-trial', 'Gemini 3.8 Flash Trial'],
  ['glm-5.3-flash-trial', 'GLM 5.3 Flash Trial'],
  ['MiniMax-M3-trial', 'MiniMax M3 Trial'],
  ['qwen3.8-max', 'Qwen 3.8 Max'],
  ['qwen3.8-max-trial', 'Qwen 3.8 Max Trial'],
]);

export function getStrategyModels(strategyValue, serviceValue) {
  const env = getStrategyEnvironment(strategyValue, serviceValue);
  const seen = new Set();
  const models = [];

  if (Object.keys(env).length === 0 && strategyValue === 'default') {
    return DEFAULT_NATIVE_STRATEGY_MODELS;
  }

  for (const [role, key] of STRATEGY_MODEL_KEYS) {
    const model = env[key]?.trim();
    if (model && !seen.has(model)) {
      seen.add(model);
      models.push({ role, model });
    }
  }

  return models;
}

export function getServiceModelFamilies(serviceValue, { client = 'opencode' } = {}) {
  return getServiceStrategies(serviceValue, { client })
    .map((strategy) => {
      const seen = new Set();
      const models = [];
      const addModel = (model, role = null) => {
        const normalized = model?.trim();
        if (!normalized) return;
        const clientModel = client === 'codex' ? codexModelFromClaudeCodeModel(normalized) : normalized;
        if (!clientModel) return;
        if (seen.has(clientModel)) {
          const existing = models.find((entry) => entry.model === clientModel);
          if (existing && !existing.role && role) existing.role = role;
          return;
        }
        seen.add(clientModel);
        models.push({ model: clientModel, role });
      };

      // Families describe launchable client models, not Claude Code's implicit
      // subagent default. Required models are the authoritative family catalog;
      // the strategy environment only supplies the role mapping when explicit.
      const environment = strategy.claudeCodeEnvironment ?? strategy.environment ?? {};
      for (const model of getRequiredModels(strategy)) {
        addModel(model);
      }
      for (const [role, key] of STRATEGY_MODEL_KEYS) {
        addModel(environment[key], role);
      }

      return {
        value: strategy.value,
        name: MODEL_FAMILY_LABELS[strategy.value] ?? strategy.selectionName ?? strategy.name ?? strategy.value,
        description: strategy.selectionDescription ?? strategy.description ?? '',
        models,
      };
    })
    .filter((family) => family.models.length > 0);
}

export function codexModelsFromClaudeCodeStrategies(serviceValue) {
  const seen = new Set();
  const models = [];

  for (const strategy of getServiceStrategies(serviceValue)) {
    for (const model of getCodexCandidateModels(strategy.value, serviceValue)) {
      const codexModel = codexModelFromClaudeCodeModel(model);
      if (codexModel && !seen.has(codexModel)) {
        seen.add(codexModel);
        models.push(codexModel);
      }
    }
  }

  return models;
}

function getCodexCandidateModels(strategyValue, serviceValue) {
  const env = getStrategyEnvironment(strategyValue, serviceValue);
  if (Object.keys(env).length === 0 && strategyValue === 'default') {
    return DEFAULT_NATIVE_STRATEGY_MODELS.map((entry) => entry.model);
  }
  return Object.values(env).map((model) => model?.trim()).filter(Boolean);
}

export function codexModelFromClaudeCodeModel(model) {
  const value = model?.trim();
  if (!value || isClaudeFamilyModel(value)) {
    return null;
  }
  return MODEL_ROUTE_METADATA[value]?.codexModel ?? value.replace(/^claude-/, '');
}

export function codexModelDisplayName(model) {
  return CODEX_DISPLAY_NAMES.get(model) ?? model;
}

export function supportsOneMillionContext(model) {
  const metadata = MODEL_ROUTE_METADATA[String(model ?? '').trim()];
  return metadata?.supports1m ?? true;
}

export function desktopRouteIdForStrategyModel(role, upstreamModel, suffix = null) {
  const metadata = MODEL_ROUTE_METADATA[upstreamModel];
  if (metadata?.desktopRouteId) {
    return metadata.desktopRouteId;
  }

  const prefix = DESKTOP_ROUTE_PREFIX_BY_ROLE[role] ?? DESKTOP_ROUTE_PREFIX_BY_ROLE.sonnet;
  return suffix ? `${prefix}-${suffix}` : prefix;
}

export function desktopLabelForStrategyModel(upstreamModel) {
  return MODEL_ROUTE_METADATA[upstreamModel]?.label ?? upstreamModel;
}

export function desktopLabelForDesktopMapping(strategyLabel, upstreamModel) {
  return MODEL_ROUTE_METADATA[upstreamModel]?.label ?? `${strategyLabel} - ${upstreamModel}`;
}

export function sortDesktopRoutes(routes) {
  const order = new Map(DESKTOP_MODEL_ORDER.map((routeId, index) => [routeId, index]));
  return [...routes].sort((left, right) => (
    (order.get(left.routeId) ?? Number.MAX_SAFE_INTEGER)
      - (order.get(right.routeId) ?? Number.MAX_SAFE_INTEGER)
  ));
}

export function isClaudeFamilyModel(model) {
  const normalized = String(model ?? '').toLowerCase();
  return normalized.startsWith('claude-fable-')
    || normalized.startsWith('claude-haiku-')
    || normalized.startsWith('claude-sonnet-')
    || normalized.startsWith('claude-opus-')
    || normalized.startsWith('aws-claude-')
    || normalized.startsWith('anthropic/claude-')
    || normalized.startsWith('cursor-aws-');
}
