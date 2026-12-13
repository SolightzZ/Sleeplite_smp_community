#!/usr/bin/env node
'use strict';

/**
 * @file Ask ChatGPT on chatgpt.com (logged in on Edge) through the browse CLI.
 *
 *   node test/gpt.js --prompt "คำถาม"            ask ChatGPT, save Q&A as .md
 *   node test/gpt.js --prompt "คำถาม" --new      start a new chat
 *   node test/gpt.js --help                      print usage, do nothing else
 *
 * The prompt is sent only through the browse CLI's argv (spawnSync with an
 * args array, never a shell string), so quotes and Thai text reach the page
 * unchanged. Edge only: the run fails unless a connected browser whose id or
 * name is Edge is reported by `browse status`, and every tab it opens is
 * pinned to that browser. The tab is named `gpt-chat` and kept open, so a
 * later run without --new continues the same conversation; each run saves
 * its Q&A as a new .md file under test/gpt-data/.
 */

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const CHAT_BASE = 'https://chatgpt.com/';
const TAB_ID = 'gpt-chat';
const DATA_DIR = path.join(__dirname, 'gpt-data');

const USAGE_LINE =
   'Usage: node test/gpt.js --prompt=TEXT [--new] [--chat=URL] [--file=PATH ...] [--out=NAME] [--timeout=SEC]';

const USAGE = [
   USAGE_LINE,
   '',
   'Send --prompt TEXT to chatgpt.com on Edge via the browse CLI and save the',
   'question and answer as a new .md file under test/gpt-data/.',
   '',
   'Options:',
   '  --prompt=TEXT    question to ask (required, also --prompt TEXT)',
   '  --new            open a new chat instead of continuing the saved session',
   '  --chat=URL       open this chat URL directly (also --chat URL)',
   '  --file=PATH      attach PATH before sending (repeatable, also --file PATH)',
   '  --out=NAME       output file name under test/gpt-data/ (also --out NAME)',
   '  --timeout=SEC    max seconds to wait for the answer, default 300',
   '  --help           print this usage and exit',
].join('\n');

const VALUE_FLAGS = new Set(['--prompt', '--chat', '--file', '--out', '--timeout']);

function parseArgs(argv) {
   const out = {
      prompt: null,
      newChat: false,
      chatUrl: null,
      files: [],
      outName: null,
      timeoutSec: 300,
      help: false,
   };

   function setValue(name, value) {
      if (name === '--prompt') out.prompt = value;
      else if (name === '--chat') out.chatUrl = value;
      else if (name === '--file') out.files.push(value);
      else if (name === '--out') out.outName = value;
      else if (name === '--timeout') {
         const n = Number(value);
         if (!Number.isFinite(n) || n <= 0) {
            throw new Error('--timeout must be a positive number of seconds');
         }
         out.timeoutSec = n;
      }
   }

   for (let i = 0; i < argv.length; i++) {
      const arg = argv[i];
      if (arg === '--help') {
         out.help = true;
      } else if (arg === '--new') {
         out.newChat = true;
      } else if (arg.startsWith('--') && arg.includes('=')) {
         const eq = arg.indexOf('=');
         const name = arg.slice(0, eq);
         if (!VALUE_FLAGS.has(name)) throw new Error('unknown flag: ' + name);
         setValue(name, arg.slice(eq + 1));
      } else if (VALUE_FLAGS.has(arg)) {
         if (i + 1 >= argv.length) throw new Error(arg + ' requires a value');
         setValue(arg, argv[++i]);
      } else if (arg.startsWith('--')) {
         throw new Error('unknown flag: ' + arg);
      } else {
         throw new Error('unexpected argument: ' + arg);
      }
   }
   return out;
}

function browseBin() {
   return process.env.BROWSE_BIN || 'browse';
}

function spawnBrowse(bin, argsArray) {
   return spawnSync(bin, argsArray, { encoding: 'utf8' });
}

function runBrowse(argsArray) {
   const bin = browseBin();
   let res = spawnBrowse(bin, argsArray);
   if (res.error && res.error.code === 'ENOENT' && bin === 'browse') {
      const fallback = path.join(os.homedir(), '.local', 'bin', 'browse.exe');
      if (fallback !== bin) res = spawnBrowse(fallback, argsArray);
   }
   if (res.error) {
      throw new Error('cannot run browse (' + bin + '): ' + res.error.message);
   }
   if (res.status !== 0) {
      const detail = String(res.stderr || res.stdout || '').trim();
      throw new Error(
         'browse ' + argsArray.join(' ') + ' failed (exit ' + res.status + ')' +
         (detail ? ': ' + detail : '')
      );
   }
   return res.stdout || '';
}

function extractJsonObject(text) {
   // Collect top-level balanced {...} blocks (string-aware), return the last
   // one that parses. Handles log lines printed before the JSON payload.
   const blocks = [];
   let depth = 0;
   let start = -1;
   let inString = false;
   let escaped = false;
   for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
         if (escaped) escaped = false;
         else if (ch === '\\') escaped = true;
         else if (ch === '"') inString = false;
         continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') {
         if (depth === 0) start = i;
         depth++;
      } else if (ch === '}') {
         depth--;
         if (depth === 0 && start >= 0) {
            blocks.push(text.slice(start, i + 1));
            start = -1;
         } else if (depth < 0) {
            depth = 0;
         }
      }
   }
   for (let i = blocks.length - 1; i >= 0; i--) {
      try {
         return JSON.parse(blocks[i]);
      } catch {
         // try the previous block
      }
   }
   throw new Error('no JSON object found in browse output');
}

function runBrowseJson(argsArray) {
   const text = runBrowse(argsArray);
   try {
      return JSON.parse(text.trim());
   } catch {
      return extractJsonObject(text);
   }
}

function isConnected(statusObj) {
   if (!statusObj || typeof statusObj !== 'object') return false;
   if (statusObj.connected === true) return true;
   if (statusObj.extension && statusObj.extension.connected === true) return true;
   const lists = [statusObj.browsers, statusObj.extension && statusObj.extension.browsers];
   for (const list of lists) {
      if (Array.isArray(list) && list.some((b) => b && b.connected === true)) return true;
   }
   return false;
}

function sleepMs(n) {
   Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, n);
}

function browserLists(statusObj) {
   if (!statusObj || typeof statusObj !== 'object') return [];
   const lists = [];
   if (Array.isArray(statusObj.browsers)) lists.push(statusObj.browsers);
   if (statusObj.extension && Array.isArray(statusObj.extension.browsers)) {
      lists.push(statusObj.extension.browsers);
   }
   return lists;
}

function edgeBrowserId(statusObj) {
   for (const list of browserLists(statusObj)) {
      const hit = list.find((b) => {
         if (!b || b.connected === false) return false;
         return /edge/i.test(String(b.id || '') + ' ' + String(b.name || ''));
      });
      if (hit) return hit.id || hit.name;
   }
   return null;
}

function validateChatUrl(url) {
   let u;
   try {
      u = new URL(url);
   } catch {
      throw new Error('--chat must be a https://chatgpt.com URL');
   }
   if (u.protocol !== 'https:' || !/(^|\.)chatgpt\.com$/i.test(u.hostname)) {
      throw new Error('--chat must be a https://chatgpt.com URL');
   }
   return u.href;
}

function ensureTab(edgeId, targetUrl) {
   runBrowseJson([
      'tabs', 'new', CHAT_BASE, '--json',
      JSON.stringify({ id: TAB_ID, browser: edgeId, keepOpen: true, group: TAB_ID }),
   ]);
   if (targetUrl) {
      const nav = runBrowseJson([
         'navigate', targetUrl, '--json', JSON.stringify({ tab: TAB_ID }),
      ]);
      if (nav && nav.challenge) {
         throw new Error(
            'ChatGPT blocked the tab (bot check) - แก้ใน Edge เองก่อน แล้วรันใหม่' +
            (nav.warning ? ': ' + nav.warning : '')
         );
      }
   }
   return TAB_ID;
}

function findComposerRef(snapshotText) {
   for (const line of String(snapshotText).split('\n')) {
      if (!/textbox|combobox/i.test(line)) continue;
      const m = line.match(/\[ref=([^\]]+)\]/);
      if (m) return m[1];
   }
   throw new Error(
      'ChatGPT composer not found - ล็อกอิน chatgpt.com ใน Edge ก่อน แล้วรันใหม่'
   );
}

function findSendRef(snapshotText) {
   // ChatGPT's contenteditable composer ignores Enter-as-submit from fill,
   // so the flow clicks the send button ref (Thai UI: button "ส่ง") instead.
   for (const line of String(snapshotText).split('\n')) {
      if (!/button/i.test(line) || !/ส่ง|send/i.test(line)) continue;
      const m = line.match(/\[ref=([^\]]+)\]/);
      if (m) return m[1];
   }
   return null;
}

function pageState(tab) {
   // Current chatgpt.com DOM has no [data-message-author-role] nodes; each
   // assistant turn is an h4 "ChatGPT พูดว่า:" (sr-only) whose parent holds
   // the heading line followed by the answer text. Keep the legacy
   // selector as a fallback.
   const expression =
      '({ url: location.href,' +
      ' busy: !!document.querySelector(\'[data-testid="stop-button"]\')' +
      '   || [...document.querySelectorAll(\'button\')].some((b) =>' +
      '        /หยุด.*(สร้าง|ตอบ)|stop generating/i.test(b.getAttribute(\'aria-label\') || \'\')),' +
      ' answers: (() => {' +
      '   const legacy = [...document.querySelectorAll(\'[data-message-author-role="assistant"]\')]' +
      '     .map((e) => (e.innerText || e.textContent || \'\'));' +
      '   if (legacy.length) return legacy;' +
      '   return [...document.querySelectorAll(\'h4\')]' +
      '     .filter((h) => /ChatGPT/.test(h.innerText || \'\'))' +
      '     .map((h) => { const t = h.parentElement?.innerText || \'\';' +
      '       const i = t.indexOf(\'\\n\'); return i >= 0 ? t.slice(i + 1) : t; });' +
      ' })() })';
   const res = runBrowseJson(['eval', String(tab), expression]);
   // The CLI prints the eval value directly; the MCP shape wraps it in .value.
   return res && typeof res === 'object' && res.value && typeof res.value === 'object'
      ? res.value
      : res;
}

function pollAnswer(tab, timeoutSec, baseline) {
   const deadline = Date.now() + timeoutSec * 1000;
   const baseCount = baseline && Array.isArray(baseline.answers) ? baseline.answers.length : 0;
   const baseLast = baseCount ? String(baseline.answers[baseCount - 1] || '').trim() : '';
   let lastText = '';
   let lastChange = Date.now();
   while (Date.now() < deadline) {
      const state = pageState(tab);
      const answers = state && Array.isArray(state.answers) ? state.answers : [];
      const text = answers.length ? String(answers[answers.length - 1] || '').trim() : '';
      const isNew = answers.length > baseCount || (text !== '' && text !== baseLast);
      if (text && isNew && !(state && state.busy)) {
         // Streamed answers pause mid-generation (e.g. before a table), so
         // "unchanged for a couple of polls" is not enough: require the
         // text to stay identical for 8s before treating it as complete.
         if (text === lastText) {
            if (Date.now() - lastChange >= 8000) return { text, url: state.url || '' };
         } else {
            lastText = text;
            lastChange = Date.now();
         }
      } else {
         lastChange = Date.now();
      }
      sleepMs(1500);
   }
   throw new Error('timed out waiting for the ChatGPT answer after ' + timeoutSec + 's');
}

function slugify(text) {
   const slug = String(text)
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
      .replace(/-+$/g, '');
   return slug || 'chat';
}

function outFileName(prompt, outName) {
   if (outName) {
      let name = path.basename(String(outName)).replace(/[<>:"/\\|?*\x00-\x1f]/g, '-');
      if (!/\.md$/i.test(name)) name += '.md';
      return name;
   }
   const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
   return stamp + '-' + slugify(prompt) + '.md';
}

function saveAnswer(prompt, answer, url, outName) {
   fs.mkdirSync(DATA_DIR, { recursive: true });
   const file = path.join(DATA_DIR, outFileName(prompt, outName));
   const title = String(prompt).split('\n')[0].slice(0, 120);
   const content = [
      '# ' + title,
      '',
      '- Date: ' + new Date().toISOString(),
      '- Chat: ' + url,
      '- Browser: Edge (browse tab `' + TAB_ID + '`)',
      '- Source: https://chatgpt.com/',
      '',
      '## Question',
      '',
      prompt,
      '',
      '## Answer',
      '',
      answer,
      '',
   ].join('\n');
   fs.writeFileSync(file, content, 'utf8');
   fs.writeFileSync(
      path.join(DATA_DIR, 'session.json'),
      JSON.stringify({ tab: TAB_ID, url, updatedAt: new Date().toISOString() }, null, 2) + '\n',
      'utf8'
   );
   return file;
}

function main() {
   let args;
   try {
      args = parseArgs(process.argv.slice(2));
   } catch (err) {
      console.error('error: ' + err.message);
      console.error(USAGE_LINE);
      return 1;
   }

   if (args.help) {
      console.log(USAGE);
      return 0;
   }

   if (!args.prompt) {
      console.error(USAGE_LINE);
      return 1;
   }

   let status;
   try {
      status = runBrowseJson(['status', '--json']);
   } catch (err) {
      console.error('error: Edge browser is not connected - เปิด Edge และต่อส่วนขยาย browse แล้วรันใหม่');
      console.error('error: ' + err.message);
      return 1;
   }
   const edgeId = edgeBrowserId(status);
   if (!edgeId) {
      console.error('error: Edge browser is not connected - เปิด Edge และต่อส่วนขยาย browse แล้วรันใหม่');
      return 1;
   }

   try {
      const targetUrl = args.chatUrl
         ? validateChatUrl(args.chatUrl)
         : args.newChat
            ? CHAT_BASE
            : null;
      const tab = ensureTab(edgeId, targetUrl);
      const ref = findComposerRef(runBrowse(['snapshot', '--tab', tab]));
      const baseline = pageState(tab);

      for (const file of args.files) {
         const abs = path.resolve(file);
         if (!fs.existsSync(abs)) throw new Error('file not found: ' + file);
         runBrowseJson(['upload', '--json', JSON.stringify({ files: [abs], tab })]);
      }

      runBrowseJson([
         'fill', '--json',
         JSON.stringify({ ref, value: args.prompt, tab }),
      ]);

      let sendRef = null;
      for (let i = 0; i < 10 && !sendRef; i++) {
         sendRef = findSendRef(runBrowse(['snapshot', '--tab', tab]));
         if (!sendRef) sleepMs(500);
      }
      if (!sendRef) throw new Error('send button not found after fill');
      runBrowseJson(['click', '--json', JSON.stringify({ ref: sendRef, tab })]);

      const { text, url } = pollAnswer(tab, args.timeoutSec, baseline);
      const saved = saveAnswer(args.prompt, text, url, args.outName);
      console.log('saved: ' + saved);
      console.log(text);
      return 0;
   } catch (err) {
      console.error('error: ' + err.message);
      return 1;
   }
}

if (require.main === module) {
   process.exit(main());
}

module.exports = {
   parseArgs, browseBin, runBrowse, runBrowseJson, isConnected, sleepMs,
   edgeBrowserId, validateChatUrl, ensureTab, findComposerRef, findSendRef, pageState,
   pollAnswer, slugify, outFileName, saveAnswer,
};
