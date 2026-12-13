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
 * unchanged. This first version only parses args and checks that the browse
 * extension is connected; the navigate/fill/poll/save flow is added on top.
 */

const { spawnSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');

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
   if (!isConnected(status)) {
      console.error('error: Edge browser is not connected - เปิด Edge และต่อส่วนขยาย browse แล้วรันใหม่');
      return 1;
   }

   console.log('OK: browser connected');
   return 0;
}

if (require.main === module) {
   process.exit(main());
}

module.exports = { parseArgs, browseBin, runBrowse, runBrowseJson, isConnected, sleepMs };
