import { createRequire } from 'node:module';
import { CliUsageError, COMMON_OPTION_DEFINITIONS, emitOptionDeprecations, isRecognizedWrapperOption, optionConsumesNextArgument, parseOptions } from './args.js';
import { warnDeprecationOnce } from './deprecations.js';
import { getLocalizedMenuRoutes, applyMenuControl, askMenu, askSelect, askYesNo, formatBreadcrumb, formatServiceHealthAlert, resolveNavigation } from './menu.js';
import { LANGUAGE_LABELS, LANGUAGE_MENU_TITLE, SUPPORTED_LANGUAGES, translate, translateHelp } from './i18n.js';
import { isServicePaused, requireServiceConfig, resolveServiceEnvToken } from '../routerlab/services.js';
import { getStoredTokenStatus } from '../security/token-store.js';
import { findStrategy, getClaudeCodeSubagentModels, isSupportedClaudeCodeSubagentModel } from '../routerlab/strategies.js';
import { print } from './commands/output.js';
import { handleAuth } from './commands/auth.js';
import { handleClaudeCode } from './commands/claude-code.js';
import {
  formatDesktopReplacementPrompt,
  handleClaudeDesktop,
  planInteractiveClaudeDesktopStart,
} from './commands/claude-desktop.js';
import { handleCodex, launchCodexForService } from './commands/codex.js';
import { handleCodexApp } from './commands/codex-app.js';
import { createLinearAppSession } from './console/linear-app.js';
import { launchOpenCodeForService } from './commands/opencode.js';
import { handleDoctor } from './commands/doctor.js';
import { handleStrategies } from './commands/strategies.js';
import { supportsStructuredConsole } from './console/prompt.js';
import { runStructuredConsole } from './console/controller.js';
import { uiText } from './console/i18n.js';

const require = createRequire(import.meta.url);
const pkg = require('../../package.json');

export const COMMAND_DEFINITIONS = [
  {
    name: 'claude-code', aliases: ['claude'], usage: 'wrapper-scionos claude-code [args]',
    description: 'Launch Claude Code through RouterLab', defaultAction: null,
    handler: ({ options }) => handleClaudeCode(options, pkg.version),
  },
  {
    name: 'auth', usage: 'wrapper-scionos auth login|logout|status|test',
    description: 'Manage RouterLab tokens', defaultAction: 'status',
    handler: ({ action, options }) => handleAuth(action, options),
  },
  {
    name: 'doctor', usage: 'wrapper-scionos doctor', description: 'Diagnose local setup',
    defaultAction: null, handler: ({ options }) => handleDoctor(options),
  },
  {
    name: 'strategies', usage: 'wrapper-scionos strategies', description: 'List RouterLab strategies',
    defaultAction: null, handler: ({ options }) => handleStrategies(options),
  },
  {
    name: 'claude-desktop', aliases: ['desktop'],
    usage: 'wrapper-scionos claude-desktop status|apply-proxy|proxy|restore-official',
    description: 'Configure Claude Desktop through the local RouterLab proxy', defaultAction: 'status',
    handler: ({ action, options }) => handleClaudeDesktop(action, options),
  },
  {
    name: 'codex', usage: 'wrapper-scionos codex launch|template|restore|status',
    description: 'Launch Codex CLI directly with RouterLab', defaultAction: 'launch',
    handler: ({ action, options }) => handleCodex(action, options),
  },
  {
    name: 'codex-app', usage: 'wrapper-scionos codex-app status|launch|restore',
    description: 'Open Codex App with a temporary, restorable gateway configuration', defaultAction: 'status',
    handler: ({ action, options }) => handleCodexApp(action, options),
  },
  {
    name: 'opencode', aliases: ['open-code'], usage: 'wrapper-scionos opencode [args]',
    description: 'Launch OpenCode through the local RouterLab proxy', defaultAction: null,
    handler: ({ options }) => launchOpenCodeForService(options),
  },
];

const COMMANDS = new Map();
for (const command of COMMAND_DEFINITIONS) {
  COMMANDS.set(command.name, command);
  for (const alias of command.aliases ?? []) COMMANDS.set(alias, command);
}
COMMANDS.set('help', { name: 'help' });
export function resolveCommandInvocation(argv) {
  for (let index = 0; index < argv.length;) {
    const argument = argv[index];
    if (argument === '--') break;
    const command = COMMANDS.get(argument);
    if (command) {
      return { command, rest: argv.filter((_, itemIndex) => itemIndex !== index) };
    }
    if (!isRecognizedWrapperOption(argument)) break;
    index += optionConsumesNextArgument(argument) ? 2 : 1;
  }
  return { command: null, rest: argv };
}

let currentLanguage = 'en';

export async function main(argv) {
  const { command, rest } = resolveCommandInvocation(argv);
  const options = parseOptions(rest);
  currentLanguage = options.language ?? 'en';
  emitOptionDeprecations(options);

  if (command?.name === 'help' || options.help) {
    showHelp(options, command?.name === 'help' ? null : command);
    return;
  }
  if (options.version) {
    print(pkg.version, { ...options, command: 'version' });
    return;
  }
  const authAction = command?.name === 'auth' ? options.positionals[0] ?? command.defaultAction : null;
  const pausedExempt = command?.name === 'auth' && ['logout', 'status'].includes(authAction);
  if (!pausedExempt && isServicePaused(options.service)) {
    throw new CliUsageError(translate(options.language, 'servicePaused', { service: options.service }));
  }
  const serviceAlert = isServicePaused(options.service) ? null : formatServiceHealthAlert(options.service, options.language);
  if (serviceAlert) {
    console.error(serviceAlert);
  }
  if (!command && options.listStrategies) {
    validateOptions('strategies', null, options, new Set(['service', 'token', 'tokenFromStdin', 'noPrompt', 'json', 'listStrategies']));
    rejectPositionals(options, 0, 'strategies');
    options.command = 'strategies';
    await handleStrategies(options);
    return;
  }
  if (!command && shouldOpenInteractiveMenu(options)) {
    if (options.noPrompt || options.json) {
      throw usageError('A command is required with --no-prompt or --json.');
    }
    await handleInteractiveMenu(options);
    return;
  }
  if (command) {
    const action = command.defaultAction ? options.positionals[0] ?? command.defaultAction : null;
    validateCommand(command.name, action, options);
    options.command = action ? command.name + ':' + action : command.name;
    await command.handler({ action, options });
    return;
  }
  if (options.json) throw usageError('--json cannot be used while launching Claude Code.');
  // A typo must never silently start Claude Code. Passthrough arguments must
  // be supplied after `--`, so reject all implicit positionals and options.
  const unknownOptions = options.positionals.filter((arg) => String(arg).startsWith('-') && arg !== '--');
  if (unknownOptions.length > 0) {
    throw usageError(translate(currentLanguage, 'unknownOptions', { options: unknownOptions.join(', ') }));
  }
  rejectPositionals(options, 0, 'claude-code');
  validateOptions('claude-code', null, options, new Set(['service', 'strategy', 'noPrompt']));
  validateClaudeOptions(options);
  options.command = 'claude-code';
  await handleClaudeCode(options, pkg.version);
}

export function hasAnyToken(serviceValue, env = process.env) {
  try {
    if (resolveServiceEnvToken(serviceValue, env)?.token) return true;
  } catch { /* fall through to stored token */ }
  try {
    return Boolean(getStoredTokenStatus(serviceValue).stored);
  } catch {
    return false;
  }
}

export function shouldOpenInteractiveMenu(options) {
  return options.positionals.length === 0 && options.forwarded.length === 0;
}

const OPTION_LABELS = {
  service: '--service', language: '--lang', strategy: '--strategy', subagentModel: '--subagent-model', model: '--model', token: '--token',
  tokenFromStdin: '--token-stdin',
  host: '--host', port: '--port', allowOrigins: '--allow-origin',
  noPrompt: '--no-prompt', yes: '--yes', dryRun: '--dry-run', json: '--json',
  listStrategies: '--list-strategies',
};

const COMMAND_OPTIONS = {
  auth: {
    login: ['service', 'token', 'tokenFromStdin', 'dryRun', 'json'],
    change: ['service', 'token', 'tokenFromStdin', 'dryRun', 'json'],
    logout: ['service', 'dryRun', 'json'],
    status: ['service', 'json'],
    test: ['service', 'token', 'tokenFromStdin', 'noPrompt', 'json'],
  },
  doctor: { '': ['service', 'json'] },
  strategies: { '': ['service', 'token', 'tokenFromStdin', 'noPrompt', 'json', 'listStrategies'] },
  'claude-desktop': {
    status: ['json'],
    'restore-official': ['yes', 'dryRun', 'json'],
    'apply-proxy': ['service', 'strategy', 'token', 'tokenFromStdin', 'noPrompt', 'host', 'port', 'yes', 'dryRun', 'json'],
    proxy: ['service', 'strategy', 'token', 'tokenFromStdin', 'noPrompt', 'host', 'port', 'allowOrigins', 'yes'],
  },
  codex: {
    launch: ['service', 'strategy', 'model', 'token', 'tokenFromStdin', 'noPrompt'],
    template: ['service', 'model', 'json'],
    restore: ['yes', 'dryRun', 'json'],
    status: ['json'],
  },
  'codex-app': {
    status: ['service', 'json'],
    launch: ['service', 'strategy', 'model', 'noPrompt', 'yes', 'dryRun', 'json'],
    restore: ['service', 'yes', 'dryRun', 'json'],
  },
  opencode: {
    '': ['service', 'strategy', 'model', 'token', 'tokenFromStdin', 'noPrompt'],
  },
};

function validateCommand(name, action, options) {
  if (name === 'claude-code') {
    if (options.json) throw usageError('--json cannot be used while launching Claude Code.');
    validateOptions(name, null, options, new Set(['service', 'strategy', 'subagentModel', 'noPrompt']));
    validateClaudeOptions(options);
    return;
  }
  if (name === 'opencode') {
    if (options.json) throw usageError('--json cannot be used while launching OpenCode.');
    validateOptions(name, null, options, new Set(['service', 'strategy', 'model', 'token', 'tokenFromStdin', 'noPrompt']));
    let service;
    try {
      service = requireServiceConfig(options.service);
    } catch (error) {
      throw usageError(error.message);
    }
    if (options.strategy && !findStrategy(options.strategy, service.value, { client: name })) {
      throw usageError('Unknown strategy "' + options.strategy + '" for service "' + service.value + '".');
    }
    return;
  }
  const actionTable = COMMAND_OPTIONS[name];
  const allowed = actionTable?.[action ?? ''];
  if (!allowed) {
    if (name === 'claude-desktop' && action === 'apply') {
      throw usageError('claude-desktop apply was removed because direct profiles expose the RouterLab token. Use "claude-desktop apply-proxy --yes".');
    }
    if (name === 'codex' && action === 'apply') {
      throw usageError('codex apply was removed. Use "codex launch"; use "codex restore" only to undo an old wrapper config.');
    }
    throw usageError('Unknown ' + name + (action ? ' action "' + action + '".' : ' action.'));
  }
  if (name === 'auth' && action === 'change') {
    warnDeprecationOnce('action:auth-change', '`auth change` is deprecated; use `auth login`.');
  }
  const allowedOptions = new Set(allowed);
  validateOptions(name, action, options, allowedOptions);
  let service;
  try {
    service = requireServiceConfig(options.service);
  } catch (error) {
    throw usageError(error.message);
  }
  if (allowedOptions.has('strategy') && options.strategy && !findStrategy(options.strategy, service.value, { client: name })) {
    throw usageError('Unknown strategy "' + options.strategy + '" for service "' + service.value + '".');
  }
  const positionalCount = actionTable[''] ? 0 : 1;
  rejectPositionals(options, positionalCount, name + (action ? ' ' + action : ''));
  if (options.forwarded.length > 0 && !(name === 'codex' && action === 'launch')) {
    throw usageError('Arguments after -- are not supported by ' + name + (action ? ' ' + action : '') + '.');
  }
}

function validateClaudeOptions(options) {
  let service;
  try {
    service = requireServiceConfig(options.service);
  } catch (error) {
    throw usageError(error.message);
  }
  if (options.strategy && !findStrategy(options.strategy, service.value)) {
    throw usageError('Unknown strategy "' + options.strategy + '" for service "' + service.value + '".');
  }
  if (options.subagentModel && !isSupportedClaudeCodeSubagentModel(options.subagentModel, service.value, options.strategy)) {
    const supported = getClaudeCodeSubagentModels(service.value).join(', ');
    throw usageError(`--subagent-model must be one of: ${supported}.`);
  }
}

function validateOptions(name, action, options, allowed) {
  for (const option of options.providedOptions) {
    if (option === 'language') continue;
    if (!allowed.has(option)) {
      throw usageError(translate(currentLanguage, 'optionNotValid', { option: OPTION_LABELS[option] ?? option, invocation: name + (action ? ' ' + action : '') }));
    }
  }
}

export function suggestCommand(value) {
  const input = String(value ?? '').toLowerCase();
  if (!input || input.startsWith('-')) return null;
  let best = null;
  for (const name of COMMANDS.keys()) {
    const distance = editDistance(input, name);
    if (distance <= 2 && (!best || distance < best.distance)) best = { name, distance };
  }
  return best?.name ?? null;
}

function editDistance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      rows[i][j] = Math.min(
        rows[i - 1][j] + 1,
        rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return rows[a.length][b.length];
}

function rejectPositionals(options, allowedCount, invocation) {
  const extras = options.positionals.slice(allowedCount);
  if (extras.length > 0) {
    const suggestion = suggestCommand(extras[0]);
    const hint = suggestion ? ' ' + translate(currentLanguage, 'didYouMean', { suggestion }) : '';
    throw usageError(translate(currentLanguage, 'unexpectedArgument', { invocation, extras: extras.join(' ') }) + hint);
  }
}

function usageError(message) {
  return new CliUsageError(message + '\n' + translate(currentLanguage, 'usageHint'));
}

function showHelp(options = {}, command = null) {
  const texts = translateHelp(options.language);
  const commandRows = command
    ? formatCommandHelp(texts, command)
    : formatCommandHelp(texts);
  const help = [
    'wrapper-scionos v' + pkg.version,
    texts.tagline,
    '',
    texts.commandsTitle,
    commandRows,
    '',
    texts.optionsTitle,
    formatOptionHelp(texts),
    '',
    ...texts.notes,
    ...(isServicePaused('llm') ? [translate(options.language, 'servicePaused', { service: 'llm' })] : []),
    uiText(options.language, 'keys'),
    '',
  ].join('\n');
  if (options.json) print({ help }, { ...options, command: 'help' });
  else console.log(help);
}
function formatCommandHelp(texts = translateHelp('en'), onlyCommand = null) {
  const definitions = onlyCommand
    ? COMMAND_DEFINITIONS.filter((command) => command.name === onlyCommand.name)
    : COMMAND_DEFINITIONS;
  const rows = [
    ...(onlyCommand ? [] : [['wrapper-scionos', texts.menu]]),
    ...definitions.map((command) => [command.usage, texts.commands[command.name] ?? command.description]),
  ];
  const width = Math.max(...rows.map(([usage]) => usage.length)) + 2;
  return rows.map(([usage, description]) => `  ${usage.padEnd(width, ' ')}${description}`).join('\n');
}

function formatOptionHelp(texts = translateHelp('en')) {
  const rows = COMMON_OPTION_DEFINITIONS.map((option) => {
    const flags = option.flags.join(', ');
    return [`${flags}${option.value ? ` ${option.value}` : ''}`, texts.options[option.flags[0]] ?? option.description];
  });
  const width = Math.max(...rows.map(([usage]) => usage.length)) + 2;
  return rows.map(([usage, description]) => `  ${usage.padEnd(width, ' ')}${description}`).join('\n');
}

export async function handleInteractiveMenu(options, overrides = {}) {
  options = { ...options };
  if (!overrides.askMenu && supportsStructuredConsole()) {
    return runStructuredConsole(options, { version: pkg.version, ...overrides.consoleDependencies });
  }
  const runtime = {
    askMenu,
    askSelect,
    handleClaudeCode,
    launchCodexForService,
    launchOpenCodeForService,
    handleInteractiveDesktopAction,
    handleAuth,
    handleStrategies,
    handleDoctor,
    ...overrides,
  };
  const service = requireServiceConfig(options.service);
  let language = options.language ?? 'en';
  let localizedRoutes = getLocalizedMenuRoutes(language);
  const app = createLinearAppSession(options, runtime, overrides.linearAppDependencies);
  const clientActions = {
    'claude-code': () => runInteractiveClaudeCode(runtime, options),
    codex: () => runInteractiveRoutedClient('Codex CLI', runtime.launchCodexForService, runtime, options, service),
    opencode: () => runInteractiveRoutedClient('OpenCode', runtime.launchOpenCodeForService, runtime, options, service),
  };
  let routeId = 'home';
  try {
    while (true) {
      try {
        const route = localizedRoutes[routeId];
        const action = await app.menu(formatBreadcrumb(routeId, language, localizedRoutes), route.items, {
          interactiveSelect: true,
          version: routeId === 'home' ? pkg.version : null,
          language,
          helpMode: routeId === 'home' ? 'home' : 'compact',
          message: `${translate(language, 'serviceActive', { service: service.label })}${routeId === 'home' && !hasAnyToken(service.value) ? '\n\n' + translate(language, 'firstLaunch') : ''}\n\n${route.message}`,
        });
        const next = resolveNavigation(routeId, action);
        if (next.kind === 'exit') { if (await app.exit()) return; continue; }
        if (next.kind === 'navigate') {
          routeId = next.routeId;
          continue;
        }
        if (action === 'language') {
          const selected = applyMenuControl(await runtime.askSelect(LANGUAGE_MENU_TITLE,
            SUPPORTED_LANGUAGES.map(value => ({ value, name: LANGUAGE_LABELS[value] })),
            { language, signal: app.signal(), helpMode: 'compact' }));
          if (SUPPORTED_LANGUAGES.includes(selected)) {
            language = selected; options.language = selected; localizedRoutes = getLocalizedMenuRoutes(language);
          }
          continue;
        }
        const clientAction = clientActions[action];
        if (clientAction) {
          const result = await app.native(clientAction);
          if (result?.kind === 'terminate') { process.exitCode = 143; return; }
          if (result?.kind === 'back') {
            routeId = 'home';
            continue;
          }
          return;
        }
        if (routeId === 'codexApp') {
          const result = await app.action(action);
          if (result?.exit && await app.exit({ interrupted: result.interrupted })) return;
        } else if (routeId === 'desktop') {
          const result = await runtime.handleInteractiveDesktopAction(action, options);
          if (result?.kind === 'terminate') return;
        } else if (routeId === 'account') {
          await runtime.handleAuth(action, { ...options, service: service.value, signal: app.signal() });
          process.exitCode = 0;
        } else if (routeId === 'tools') {
          if (action === 'strategies') await runtime.handleStrategies(options);
          if (action === 'doctor') await runtime.handleDoctor(options);
          process.exitCode = 0;
        }
      } catch (error) {
        if (app.terminating()) return;
        if (!['ExitPromptError', 'AbortPromptError', 'AbortError', 'MenuExitError'].includes(error.name)) throw error;
        if (await app.exit({ interrupted: error.name !== 'MenuExitError' })) return;
        routeId = 'home';
      }
    }
  } catch (error) { if (!app.terminating()) throw error; }
  finally { await app.shutdown(); }
}

async function runInteractiveClaudeCode(runtime, options) {
  try {
    const passthrough = options.passthrough ?? [];
    const result = await runtime.handleClaudeCode({ ...options, passthrough, allowBack: true, updateProcessExitCode: false }, pkg.version, passthrough);
    if (result?.exitCode === 143) return { kind: 'terminate' };
    process.exitCode = 0;
    return { kind: 'back' };
  } catch (error) {
    if (error?.name === 'MenuBackError') return { kind: 'back' };
    if (error?.name === 'MenuExitError') throw error;
    console.error(`ERROR Claude Code could not start: ${error.message}`);
    process.exitCode = 0;
    return { kind: 'back' };
  }
}

async function runInteractiveRoutedClient(label, launch, runtime, options, service) {
  try {
    const exitCode = await launch.call(runtime, {
      ...options,
      service: service.value,
      interactiveMenu: true,
      updateProcessExitCode: false,
    });
    if (exitCode === 143) return { kind: 'terminate' };
    if (exitCode === undefined || exitCode === 0) { process.exitCode = 0; return { kind: 'back' }; }
    console.error(`ERROR ${label} exited with code ${exitCode}. Returning to ScioNos Wrapper.`);
  } catch (error) {
    if (error?.name === 'MenuBackError') return { kind: 'back' };
    if (error?.name === 'MenuExitError') throw error;
    console.error(`ERROR ${label} could not start for ${service.label}: ${error.message}`);
  }
  process.exitCode = 0;
  return { kind: 'back' };
}

export async function handleInteractiveDesktopAction(action, options, overrides = {}) {
  const runtime = {
    askYesNo,
    handleClaudeDesktop,
    planInteractiveClaudeDesktopStart,
    ...overrides,
  };
  const desktopOptions = { ...options };
  if (action === 'proxy') {
    const plan = runtime.planInteractiveClaudeDesktopStart(options);
    if (plan.requiresConfirmation) {
      const confirmed = await runtime.askYesNo(formatDesktopReplacementPrompt(plan, options.language), false);
      if (!confirmed) return { kind: 'cancelled' };
    }
    desktopOptions.interactiveDesktopPlan = plan;
    desktopOptions.returnToMenuOnSigint = true;
  } else if (action === 'restore-official') {
    desktopOptions.yes = await runtime.askYesNo(translate(options.language, 'restoreOfficialConfirm'), false);
  }
  return runtime.handleClaudeDesktop(action, desktopOptions);
}
