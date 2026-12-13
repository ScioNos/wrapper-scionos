import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { MAIN_MENU_ITEMS } from '../src/cli/menu.js';
import { translate } from '../src/cli/i18n.js';
import { isServicePaused } from '../src/routerlab/services.js';
import { findWindowsExecutable } from '../src/platform/detect.js';
import { spawnTestProcess, waitForTestChild, withCleanup } from './support/lifecycle.mjs';
import { terminateChildTree } from '../src/platform/process.js';

let requestedArgs = process.argv.slice(2);
let displayLabel = null;
let selectionMode = 'arrows';
if (requestedArgs[0] === '--label') {
  displayLabel = requestedArgs[1];
  requestedArgs = requestedArgs.slice(2);
}
if (requestedArgs[0] === '--selection') {
  selectionMode = requestedArgs[1];
  requestedArgs = requestedArgs.slice(2);
}

const [requestedCommand, ...args] = requestedArgs;
assert.ok(requestedCommand, 'Usage: node tests/entry-mode-smoke.mjs <command> [...args]');
const languageOptionIndex = args.findIndex((arg) => arg === '--lang' || arg === '--language');
const requestedLanguage = languageOptionIndex === -1 ? 'en' : args[languageOptionIndex + 1] ?? 'en';
const menuPrompt = {
  fr: 'Choisissez une destination :',
  de: 'Wohin möchten Sie gehen?',
  en: 'Choose where you want to go:',
}[String(requestedLanguage).toLowerCase().split('-')[0]] ?? 'Choose where you want to go:';

function resolveCommand(command) {
  if (process.platform !== 'win32') return command;
  if (command === 'npx') return path.join(path.dirname(process.execPath), 'npx.cmd');
  if (!path.extname(command)) {
    if (fs.existsSync(command + '.cmd')) return command + '.cmd';
    return findWindowsExecutable(command) ?? command;
  }
  return command;
}

const command = resolveCommand(requestedCommand);
const child = spawnTestProcess(command, args, {
  stdio: ['pipe', 'pipe', 'pipe'],
  env: process.env,
});

let stdout = '';
let stderr = '';
let answered = false;
const exitMenu = () => {
  const menuOpened = stdout.includes(menuPrompt) || stdout.includes('Claude Code');
  if (answered || !menuOpened) return;
  answered = true;
  child.stdin.write(selectionMode === 'numeric'
    ? '0\r'
    : '\u001b[B'.repeat(MAIN_MENU_ITEMS.length - 1) + '\r');
};

child.stdout.on('data', (chunk) => {
  stdout += chunk;
  exitMenu();
});
child.stderr.on('data', (chunk) => {
  stderr += chunk;
});

let timeout;
const result = await withCleanup(() => new Promise((resolve, reject) => {
  child.once('error', reject);
  child.once('close', (code, signal) => resolve({ code, signal }));
  timeout = setTimeout(() => reject(new Error(`Entry-mode smoke timed out.\nstdout:\n${stdout}\nstderr:\n${stderr}`)), 60000);
}), [() => clearTimeout(timeout), () => terminateChildTree(child), () => waitForTestChild(child)]);

assert.equal(result.signal, null, `CLI was terminated by ${result.signal}.\nstderr:\n${stderr}`);
const label = displayLabel ?? `${requestedCommand} ${args.join(' ')}`.trim();
if (args.includes('llm') && isServicePaused('llm')) {
  assert.equal(answered, false, 'A paused service must not open the menu.');
  assert.equal(result.code, 2, stderr);
  assert.ok(stderr.includes(translate(requestedLanguage, 'servicePaused', { service: 'llm' })), stderr);
  console.log(label + ': pause message OK');
} else {
  checkMenu();
  console.log(label + ': interactive menu OK');
}

function checkMenu() {
  assert.equal(answered, true, `Interactive menu did not open.\nstdout:\n${stdout}\nstderr:\n${stderr}`);
  assert.equal(result.code, 0, `CLI exited with ${result.code}.\nstdout:\n${stdout}\nstderr:\n${stderr}`);
  assert.match(stdout, new RegExp(menuPrompt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  if (args.includes('llm')) {
    if (String(requestedLanguage).toLowerCase().startsWith('fr')) {
      assert.match(stdout, /Service actif : RouterLab LLM/);
      assert.match(stderr, /Service LLM actif — les modèles disponibles peuvent varier/);
    } else if (String(requestedLanguage).toLowerCase().startsWith('de')) {
      assert.match(stdout, /Aktiver Dienst: RouterLab LLM/);
      assert.match(stderr, /LLM-Dienst aktiv — verfügbare Modelle können variieren/);
    } else {
      assert.match(stdout, /Active service: RouterLab LLM/);
      assert.match(stderr, /Active LLM service — available models may vary/);
    }
  } else {
    if (String(requestedLanguage).toLowerCase().startsWith('fr')) {
      assert.match(stdout, /Service actif : RouterLab(?! LLM)/);
    } else if (String(requestedLanguage).toLowerCase().startsWith('de')) {
      assert.match(stdout, /Aktiver Dienst: RouterLab(?! LLM)/);
    } else {
      assert.match(stdout, /Active service: RouterLab(?! LLM)/);
    }
    assert.doesNotMatch(stderr, /LIMITED AVAILABILITY/);
  }
}
