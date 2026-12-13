import test from 'node:test';
import assert from 'node:assert/strict';
import { stripVTControlCharacters } from 'node:util';
import { handleInteractiveDesktopAction, handleInteractiveMenu, main, shouldOpenInteractiveMenu } from '../src/cli/main.js';
import { getAuthMenuContext } from '../src/cli/commands/auth.js';
import { parseOptions } from '../src/cli/args.js';
import { getLocalizedMenuRoutes, AUTH_MENU_ITEMS, CLAUDE_DESKTOP_MENU_ITEMS, MAIN_MENU_ITEMS, MENU_ROUTES, TOOLS_MENU_ITEMS, applyMenuControl, formatBanner, formatBreadcrumb, formatMenu, formatSelectChoice, formatServiceHealthAlert, MenuBackError, MenuExitError, resolveMenuChoice, resolveMenuInput, resolveNavigation } from '../src/cli/menu.js';

test('default menu exposes the supported coding clients', () => {
  const labels = MAIN_MENU_ITEMS.map((item) => item.label);
  assert.deepEqual(labels, ['Claude Code', 'Claude Desktop', 'Codex CLI', 'OpenCode CLI', 'Claude Cowork', 'Codex App', 'Account & access', 'Tools & diagnostics', 'Language / Langue / Sprache', 'Exit']);
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, 'l').value, 'language');
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, '1').value, 'claude-code');
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, '3').value, 'codex');
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, '5').value, 'claude-cowork');
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, '6').value, 'codex-app');
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, '7').value, 'auth');
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, '8').value, 'tools');
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, 'Claude Desktop').value, 'claude-desktop');
  assert.match(formatMenu('ScioNos Wrapper', MAIN_MENU_ITEMS), /Claude Code/);
  assert.match(formatMenu('ScioNos Wrapper', MAIN_MENU_ITEMS), /Claude Desktop/);
  assert.equal(resolveMenuChoice(MAIN_MENU_ITEMS, 'Codex CLI').value, 'codex');
  assert.match(formatMenu('ScioNos Wrapper', MAIN_MENU_ITEMS), /Codex CLI/);
  assert.match(formatMenu('ScioNos Wrapper', MAIN_MENU_ITEMS), /OpenCode CLI/);
  const banner = formatBanner('ScioNos Wrapper', '1.0.0');
  const plainBanner = stripVTControlCharacters(banner);
  assert.match(plainBanner, /ScioNos Wrapper/);
  assert.match(plainBanner, /Compatible Windows, macOS, Linux/);
  assert.match(banner, /https:\/\/github\.com\/aaddrick\/claude-desktop-debian/);
  assert.doesNotMatch(plainBanner, /ScioNos\s+✕\s+Claude Code/);
  assert.match(
    stripVTControlCharacters(formatBanner('ScioNos Wrapper', '1.0.0', { language: 'de' })),
    /Kompatibel mit Windows, macOS und Linux über/,
  );
  const genericBanner = stripVTControlCharacters(formatBanner('Claude Desktop'));
  assert.match(genericBanner, /Claude Desktop/);
  assert.doesNotMatch(genericBanner, /Compatible Windows, macOS, Linux/);
  assert.doesNotMatch(genericBanner, /v1\.0\.0/);
  assert.match(
    stripVTControlCharacters(formatMenu('Claude Desktop', CLAUDE_DESKTOP_MENU_ITEMS, {
      banner: true,
      version: '1.0.0',
    })),
    /Claude Desktop/,
  );
  assert.match(stripVTControlCharacters(formatBanner('A'.repeat(60))), /A{60}/);
  const llmAlert = stripVTControlCharacters(formatServiceHealthAlert(' LLM '));
  assert.match(llmAlert, /Active LLM service — available models may vary/);
  assert.match(llmAlert, /╔═+╗/);
  assert.match(stripVTControlCharacters(formatServiceHealthAlert('llm', 'fr')), /ℹ Service LLM actif — les modèles disponibles peuvent varier/);
  assert.match(stripVTControlCharacters(formatServiceHealthAlert('llm', 'de')), /LLM-Dienst aktiv — verfügbare Modelle können variieren/);
  assert.equal(formatServiceHealthAlert('routerlab'), '');
  assert.deepEqual(formatSelectChoice(MAIN_MENU_ITEMS[0]), {
    name: 'Claude Code',
    value: 'claude-code',
    description: 'Start a coding session through RouterLab.',
    short: 'Claude Code',
    key: '1',
  });
  assert.deepEqual(formatSelectChoice(MAIN_MENU_ITEMS[2]), {
    name: 'Codex CLI',
    value: 'codex',
    description: 'Start a Codex session through RouterLab.',
    short: 'Codex CLI',
    key: '3',
  });
  assert.deepEqual(formatSelectChoice(MAIN_MENU_ITEMS[3]), {
    name: 'OpenCode CLI',
    value: 'opencode',
    description: 'Start an OpenCode session through RouterLab.',
    short: 'OpenCode CLI',
    key: '4',
  });
});

test('empty menus render safely', () => {
  assert.match(formatMenu('Empty menu', []), /No options available/);
});

test('interactive Claude Code menu route preserves explicit passthrough arguments', async () => {
  const forwarded = ['--print', 'hello'];
  const actions = ['claude-code', 'quit'];
  let received = null;
  await handleInteractiveMenu({ ...parseOptions(['--', ...forwarded]), passthrough: forwarded }, {
    askMenu: async () => actions.shift(),
    handleClaudeCode: async (options, _version, args) => {
      received = { options, args };
      return { kind: 'launched' };
    },
  });
  assert.deepEqual(received.args, forwarded);
  assert.deepEqual(received.options.passthrough, forwarded);
});

test('wrapper options without a command keep the user in the main menu', () => {
  assert.equal(shouldOpenInteractiveMenu(parseOptions([])), true);
  assert.equal(shouldOpenInteractiveMenu(parseOptions(['--service', 'llm'])), true);
  assert.equal(shouldOpenInteractiveMenu(parseOptions(['--service', 'llm', '--strategy', 'claude-gpt'])), true);
  assert.equal(parseOptions(['codex', 'launch', '--model', 'deepseek-v4.1-flash']).model, 'deepseek-v4.1-flash');
  assert.equal(parseOptions(['codex', 'launch', '--strategy', 'open-source']).strategy, 'open-source');
  assert.equal(parseOptions(['--lang', 'fr']).language, 'fr');
  assert.equal(parseOptions(['--language=de']).language, 'de');
  assert.throws(() => parseOptions(['--lang', 'it']), /--lang must be one of: en, fr, de/);
  assert.equal(Object.hasOwn(parseOptions(['codex', 'launch']), 'transport'), false);
  assert.throws(() => parseOptions(['codex', 'launch', '--direct']), /--direct has been removed/);
  assert.throws(() => parseOptions(['codex', 'launch', '--transport', 'direct']), /--transport has been removed/);
  assert.throws(() => parseOptions(['codex', 'launch', '--proxy']), /--proxy has been removed/);
  assert.throws(() => parseOptions(['--direct']), /removed from Wrapper-ScioNos/);
  assert.equal(shouldOpenInteractiveMenu(parseOptions(['--', '-p', 'hello'])), false);
  assert.equal(shouldOpenInteractiveMenu(parseOptions(['-p', 'hello'])), false);
});

test('interactive menu routes are translated without changing their actions', () => {
  const french = getLocalizedMenuRoutes('fr');
  const german = getLocalizedMenuRoutes('de');
  assert.equal(french.home.items.find((item) => item.value === 'codex').key, '3');
  assert.equal(french.home.items.find((item) => item.value === 'codex').label, 'Codex CLI');
  assert.equal(french.home.items.find((item) => item.value === 'auth').label, 'Compte et accès');
  assert.equal(french.account.message, 'Choisissez une action de compte :');
  assert.equal(french.account.items.at(-1).key, '0');
  assert.equal(german.tools.items.find((item) => item.value === 'doctor').label, 'Diagnose ausführen');
  assert.equal(formatBreadcrumb('account', 'fr', french), 'ScioNos Wrapper  ›  Compte et accès');
});

test('Codex launch validates a direct model-family strategy', async () => {
  await assert.rejects(
    () => main(['codex', 'launch', '--strategy', 'missing']),
    (error) => error.exitCode === 2 && /Unknown strategy/.test(error.message),
  );
});

test('Claude Desktop menu keeps only the simple customer actions', () => {
  assert.deepEqual(CLAUDE_DESKTOP_MENU_ITEMS.map((item) => item.value), [
    'proxy',
    'restore-official',
    'status',
    'back',
  ]);
  assert.deepEqual(formatSelectChoice(CLAUDE_DESKTOP_MENU_ITEMS[0]), {
    name: 'Start Local Mapping',
    value: 'proxy',
    description: 'Configure the selected Desktop mapping and run the local proxy.',
    short: 'Start Local Mapping',
    key: '1',
  });
});

test('interactive select menus stay compact without separator rows', () => {
  for (const items of [MAIN_MENU_ITEMS, CLAUDE_DESKTOP_MENU_ITEMS, AUTH_MENU_ITEMS, TOOLS_MENU_ITEMS]) {
    assert.equal(items.some((item) => !item.label || !item.value), false);
  }
});

test('every submenu ends with the same route back to the home screen', () => {
  for (const items of [CLAUDE_DESKTOP_MENU_ITEMS, AUTH_MENU_ITEMS, TOOLS_MENU_ITEMS]) {
    const back = items.at(-1);
    assert.equal(back.value, 'back');
    assert.equal(back.key, '0');
    assert.equal(back.label, '← Back to home');
    assert.match(back.description, /main menu/);
  }
  assert.equal(MAIN_MENU_ITEMS.some((item) => item.value === 'back'), false);
  assert.equal(MAIN_MENU_ITEMS.at(-1).value, 'quit');
});

test('the interactive navigation model has predictable parents and actions', () => {
  assert.deepEqual(Object.keys(MENU_ROUTES), ['home', 'desktop', 'codexApp', 'account', 'tools']);
  assert.deepEqual(resolveNavigation('home', 'claude-cowork'), { kind: 'navigate', routeId: 'desktop' });
  assert.deepEqual(resolveNavigation('home', 'codex-app'), { kind: 'navigate', routeId: 'codexApp' });
  assert.deepEqual(resolveNavigation('home', 'claude-desktop'), { kind: 'navigate', routeId: 'desktop' });
  assert.deepEqual(resolveNavigation('home', 'auth'), { kind: 'navigate', routeId: 'account' });
  assert.deepEqual(resolveNavigation('desktop', 'back'), { kind: 'navigate', routeId: 'home' });
  assert.deepEqual(resolveNavigation('account', 'status'), { kind: 'action', action: 'status' });
  assert.deepEqual(resolveNavigation('home', 'quit'), { kind: 'exit' });
  assert.deepEqual(resolveNavigation('tools', 'q'), { kind: 'exit' });
  assert.deepEqual(resolveNavigation('tools', 'quit'), { kind: 'exit' });
  assert.deepEqual(resolveNavigation('tools', 'back'), { kind: 'navigate', routeId: 'home' });
  assert.equal(formatBreadcrumb('home'), 'ScioNos Wrapper');
  assert.equal(formatBreadcrumb('desktop'), 'ScioNos Wrapper  ›  Claude Desktop / Cowork');
});

test('linear language selection refreshes menus and launch language while preserving the selected service', async () => {
  const options = parseOptions(['--service', 'llm', '--lang', 'en']);
  const actions = ['language', 'claude-code', 'language', 'quit'];
  const languages = ['fr', 'back'];
  const observed = [];
  await handleInteractiveMenu(options, {
    askMenu: async (title, items, config) => {
      const action = actions.shift();
      if (observed.length) {
        assert.equal(config.language, 'fr');
        assert.match(items.find(item => item.value === 'language').label, /Français/);
      }
      return action;
    },
    askSelect: async (title, choices) => {
      assert.equal(title, 'Language / Langue / Sprache');
      assert.deepEqual(choices.map(choice => choice.name), ['English', 'Français', 'Deutsch']);
      return languages.shift();
    },
    handleClaudeCode: async config => { observed.push(config.language); assert.equal(config.service, 'llm'); return { exitCode: 0 }; },
  });
  assert.deepEqual(observed, ['fr']);
  assert.equal(options.language, 'en', 'Menu changes must not mutate caller options.');
});

test('menu controls use declared keys and support text aliases', () => {
  assert.equal(resolveMenuInput(MAIN_MENU_ITEMS, '4').choice.value, 'opencode');
  assert.equal(resolveMenuInput(MAIN_MENU_ITEMS, 'OpenCode CLI').value, 'opencode');
  assert.equal(resolveMenuInput(CLAUDE_DESKTOP_MENU_ITEMS, '0').choice.value, 'back');
  assert.equal(resolveMenuInput(CLAUDE_DESKTOP_MENU_ITEMS, 'back').value, 'back');
  assert.equal(resolveMenuInput(MAIN_MENU_ITEMS, 'q').value, 'quit');
  assert.equal(resolveMenuInput(MAIN_MENU_ITEMS, 'exit').value, 'quit');
  assert.equal(resolveMenuInput(MAIN_MENU_ITEMS, 'not-a-choice'), null);
  assert.equal(applyMenuControl('back'), null);
  assert.throws(() => applyMenuControl('back', { allowBack: false }), (error) => error instanceof MenuBackError && error.exitCode === 130);
  assert.throws(() => applyMenuControl('quit'), (error) => error instanceof MenuExitError && error.exitCode === 0);
});

test('interactive Claude Desktop actions confirm replacements and pass return-to-menu behavior', async () => {
  const options = parseOptions(['--service', 'llm']);
  const replacementPlan = {
    action: 'replace',
    requiresConfirmation: true,
    current: {
      serviceValue: 'routerlab',
      strategyValue: 'default',
      strategyValues: ['default'],
      host: '127.0.0.1',
      port: 15721,
    },
    config: {
      serviceValue: 'llm',
      strategyValue: 'claude',
      strategyValues: ['claude'],
      host: '127.0.0.1',
      port: 15721,
    },
    credential: { token: 'never-print-this' },
  };
  let handled = false;
  const cancelled = await handleInteractiveDesktopAction('proxy', options, {
    planInteractiveClaudeDesktopStart: () => replacementPlan,
    askYesNo: async (message, defaultValue) => {
      assert.match(message, /routerlab/);
      assert.match(message, /llm/);
      assert.doesNotMatch(message, /never-print-this/);
      assert.equal(defaultValue, false);
      return false;
    },
    handleClaudeDesktop: async () => {
      handled = true;
    },
  });
  assert.deepEqual(cancelled, { kind: 'cancelled' });
  assert.equal(handled, false);

  const started = await handleInteractiveDesktopAction('proxy', options, {
    planInteractiveClaudeDesktopStart: () => ({ ...replacementPlan, requiresConfirmation: false }),
    handleClaudeDesktop: async (action, desktopOptions) => {
      assert.equal(action, 'proxy');
      assert.equal(desktopOptions.returnToMenuOnSigint, true);
      assert.equal(desktopOptions.interactiveDesktopPlan.action, 'replace');
      return { kind: 'back', signal: 'SIGINT', exitCode: 0 };
    },
  });
  assert.deepEqual(started, { kind: 'back', signal: 'SIGINT', exitCode: 0 });
});

test('interactive menu routes Claude Desktop actions for the selected service and returns cleanly', async () => {
  const actions = ['claude-desktop', 'proxy', 'back', 'quit'];
  const seenMessages = [];
  let desktopCalls = 0;
  await handleInteractiveMenu(parseOptions(['--service', 'llm']), {
    askMenu: async (_title, _items, menuOptions) => {
      seenMessages.push(menuOptions.message);
      return actions.shift();
    },
    handleInteractiveDesktopAction: async (action, options) => {
      desktopCalls += 1;
      assert.equal(action, 'proxy');
      assert.equal(options.service, 'llm');
      return { kind: 'back', signal: 'SIGINT', exitCode: 0 };
    },
  });
  assert.equal(desktopCalls, 1);
  assert.equal(actions.length, 0);
  assert.equal(seenMessages.every((message) => /Active service: RouterLab LLM/.test(message)), true);
});

test('interactive menu launches Codex directly with the selected service', async (t) => {
  for (const serviceCase of [
    { args: [], service: 'routerlab', label: 'RouterLab' },
    { args: ['--service', 'llm'], service: 'llm', label: 'RouterLab LLM' },
  ]) {
    await t.test(serviceCase.service, async () => {
      const messages = [];
      let launched = 0;
      await handleInteractiveMenu(parseOptions(serviceCase.args), {
        askMenu: async (_title, _items, menuOptions) => {
          messages.push(menuOptions.message);
          return messages.length === 1 ? 'codex' : 'quit';
        },
        launchCodexForService: async (options) => {
          launched += 1;
          assert.equal(options.service, serviceCase.service);
          assert.equal(options.interactiveMenu, true);
          assert.equal(options.updateProcessExitCode, false);
          return 0;
        },
      });
      assert.equal(launched, 1);
      assert.equal(messages.length, 2);
      assert.match(messages[0], new RegExp(`Active service: ${serviceCase.label}`));
    });
  }
});

test('interactive Codex failures report the error and return to the home menu', async (t) => {
  const previousExitCode = process.exitCode;
  const originalError = console.error;
  const errors = [];
  console.error = (...values) => errors.push(values.join(' '));
  try {
    await t.test('non-zero child exit', async () => {
      const actions = ['codex', 'quit'];
      process.exitCode = 9;
      await handleInteractiveMenu(parseOptions(['--service', 'llm']), {
        askMenu: async () => actions.shift(),
        launchCodexForService: async () => 9,
      });
      assert.equal(actions.length, 0);
      assert.equal(process.exitCode, 0);
      assert.match(errors.at(-1), /exited with code 9/);
    });

    await t.test('startup exception', async () => {
      const actions = ['codex', 'quit'];
      await handleInteractiveMenu(parseOptions([]), {
        askMenu: async () => actions.shift(),
        launchCodexForService: async () => {
          throw new Error('test startup failure');
        },
      });
      assert.equal(actions.length, 0);
      assert.equal(process.exitCode, 0);
      assert.match(errors.at(-1), /could not start for RouterLab: test startup failure/);
    });
  } finally {
    console.error = originalError;
    if (previousExitCode === undefined) process.exitCode = 0;
    else process.exitCode = previousExitCode;
  }
});

test('interactive menu launches OpenCode with the selected service', async () => {
  const actions = ['opencode', 'quit'];
  let launched = 0;
  await handleInteractiveMenu(parseOptions(['--service', 'llm']), {
    askMenu: async () => actions.shift(),
    launchOpenCodeForService: async (options) => {
      launched += 1;
      assert.equal(options.service, 'llm');
      assert.equal(options.updateProcessExitCode, false);
      return 0;
    },
  });
  assert.equal(launched, 1);
  assert.equal(actions.length, 0);
});

test('linear menu exits on native SIGTERM and returns home on SIGINT for all clients', async () => {
  const previousExitCode = process.exitCode;
  const originalError = console.error;
  console.error = () => {};
  try {
    for (const client of ['claude-code', 'codex', 'opencode']) for (const code of [130, 143]) {
      const actions = [client, 'quit'];
      const result = client === 'claude-code' ? { kind: 'launched', exitCode: code } : code;
      await handleInteractiveMenu(parseOptions([]), {
        askMenu: async () => actions.shift(),
        handleClaudeCode: async () => result,
        launchCodexForService: async () => result,
        launchOpenCodeForService: async () => result,
      });
      assert.equal(actions.length, code === 143 ? 1 : 0);
      assert.equal(process.exitCode, code === 143 ? 143 : 0);
    }
  } finally { process.exitCode = previousExitCode; console.error = originalError; }
});

test('auth menu uses the command-selected service', () => {
  const routerlab = getAuthMenuContext(parseOptions([]));
  assert.equal(routerlab.service.value, 'routerlab');
  assert.equal(routerlab.title, 'Auth (RouterLab)');
  assert.equal(routerlab.options.service, 'routerlab');

  const llm = getAuthMenuContext(parseOptions(['--service', 'llm']));
  assert.equal(llm.service.value, 'llm');
  assert.equal(llm.title, 'Auth (RouterLab LLM)');
  assert.equal(llm.options.service, 'llm');
});

test('Codex apply command is rejected before writing config', async () => {
  await assert.rejects(
    () => main(['codex', 'apply', '--yes']),
    /codex apply was removed/,
  );
});

test('Claude Code rejects command-line tokens without changing other command interfaces', async () => {
  await assert.rejects(
    () => main(['claude-code', '--token', 'visible-token-with-enough-length']),
    (error) => error.exitCode === 2 && /--token is not valid for claude-code/.test(error.message),
  );
  assert.equal(
    parseOptions(['codex', 'launch', '--token', 'codex-token-with-enough-length']).token,
    'codex-token-with-enough-length',
  );
  assert.equal(
    parseOptions(['auth', 'test', '--token', 'auth-token-with-enough-length']).token,
    'auth-token-with-enough-length',
  );
});

test('Claude Code rejects GLM 5.3 as a RouterLab subagent before launch', async () => {
  await assert.rejects(
    () => main(['claude-code', '--service', 'routerlab', '--subagent-model', 'glm-5.3']),
    (error) => error.exitCode === 2
      && /--subagent-model must be one of: claude-haiku-5-5, aws-claude-haiku-5-5, gpt-6-luna, deepseek-v4\.1-flash-1017, glm-5\.3-flash\./.test(error.message),
  );
});

test('boolean options reject inline values instead of passing them to a child', () => {
  assert.throws(() => parseOptions(['--no-prompt=true']), /--no-prompt does not take a value/);
  assert.throws(() => parseOptions(['--json=true']), /--json does not take a value/);
  assert.throws(() => parseOptions(['--dry-run=yes']), /--dry-run does not take a value/);
  assert.equal(parseOptions(['--service=llm']).service, 'llm');
});

test('implicit launch rejects command and option typos', async () => {
  await assert.rejects(() => main(['doctro']), /Unexpected argument for claude-code: doctro/);
  await assert.rejects(() => main(['--servcie', 'llm']), /Unknown option\(s\): --servcie/);
});

test('help text is localized in English, French and German', async () => {
  const { translateHelp } = await import('../src/cli/i18n.js');
  const en = translateHelp('en');
  const fr = translateHelp('fr');
  const de = translateHelp('de');
  assert.equal(en.commandsTitle, 'Commands:');
  assert.equal(fr.commandsTitle, 'Commandes :');
  assert.equal(de.commandsTitle, 'Befehle:');
  for (const texts of [en, fr, de]) {
    assert.deepEqual(Object.keys(texts.commands).sort(), Object.keys(en.commands).sort());
    assert.deepEqual(Object.keys(texts.options).sort(), Object.keys(en.options).sort());
    assert.equal(texts.notes.length, en.notes.length);
  }
  assert.equal(translateHelp('xx').commandsTitle, 'Commands:');
});

test('command suggestions catch common typos only', async () => {
  const { suggestCommand } = await import('../src/cli/main.js');
  assert.equal(suggestCommand('opencod'), 'opencode');
  assert.equal(suggestCommand('claud-code'), 'claude-code');
  assert.equal(suggestCommand('docteur'), 'doctor');
  assert.equal(suggestCommand('xyzzy'), null);
  assert.equal(suggestCommand('--bogus'), null);
});

test('usage errors are localized with a suggestion', async () => {
  await assert.rejects(
    main(['opencod', '--lang', 'fr']),
    /Vouliez-vous dire « opencode » \?/,
  );
  await assert.rejects(
    main(['doctor', '--bogus', '--lang', 'de']),
    /Unerwartetes Argument für doctor/,
  );
});

test('paused llm service rejects launches and diagnostics with localized usage errors', async () => {
  await assert.rejects(
    main(['opencode', '--service', 'llm', '--lang', 'fr']),
    /temporairement en pause/,
  );
  await assert.rejects(
    main(['--service', 'llm', '--lang', 'en']),
    /temporarily paused/,
  );
  for (const args of [['--service', 'llm', 'doctor'], ['doctor', '--service', 'llm']]) {
    await assert.rejects(main([...args, '--lang', 'de', '--json']), {
      exitCode: 2, code: 'invalid_usage', message: /vorübergehend pausiert.*--service routerlab/,
    });
  }
});

test('paused llm service still permits auth status and logout previews', async (t) => {
  const log = t.mock.method(console, 'log', () => {});
  await main(['auth', 'status', '--service', 'llm', '--json']);
  await main(['--service', 'llm', 'auth', 'logout', '--dry-run', '--json']);
  const reports = log.mock.calls.map(call => JSON.parse(call.arguments[0]));
  assert.deepEqual(reports.map(r => [r.ok, r.command, r.data.service]), [
    [true, 'auth:status', 'llm'],
    [true, 'auth:logout', 'llm'],
  ]);
  assert.equal(reports[1].data.dryRun, true);
});

test('command help stays localized and accessible when llm is paused', async (t) => {
  const log = t.mock.method(console, 'log', () => {});
  await main(['codex', '--help', '--lang', 'fr', '--service', 'llm', '--json']);
  const { data: { help } } = JSON.parse(log.mock.calls[0].arguments[0]);
  assert.match(help, /Commandes :/);
  assert.match(help, /wrapper-scionos codex launch/);
  assert.doesNotMatch(help, /wrapper-scionos opencode/);
  assert.match(help, /temporairement en pause.*--service routerlab/);
});
