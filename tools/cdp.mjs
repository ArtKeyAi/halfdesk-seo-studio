// Drives a Dashagent test instance over the DevTools protocol (Node's own WebSocket, no dependencies).
//   node tools/cdp.mjs <port> targets
//   node tools/cdp.mjs <port> eval <target-match> "<js expression>"
//   node tools/cdp.mjs <port> shot <target-match> <out.png>
//   node tools/cdp.mjs <port> keys <target-match> "<text>" | key <target-match> <Enter|Escape|Tab|ctrl+1|...>
//   node tools/cdp.mjs <port> click <target-match> "<css selector or text:Button label>"
// <target-match> is a substring of a target's url or title (the main window: "index.html"; a dashboard: "dashboard").
// For the test instance only (suites\_app\start-test-instance.ps1); never point it at the user's own Dashagent.
import { writeFileSync } from 'node:fs';

const [port, command, match, ...rest] = process.argv.slice(2);
if (!port || !command) {
  console.error('Usage: node tools/cdp.mjs <port> targets|eval|shot|keys|key|click …');
  process.exit(2);
}
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
if (command === 'targets') {
  for (const target of targets) console.log(`${target.type}\t${target.title}\t${target.url}`);
  process.exit(0);
}
const target = targets.find((entry) => entry.type !== 'service_worker' && (entry.url.includes(match) || entry.title.includes(match)));
if (!target) {
  console.error(`No target matches "${match}".`);
  process.exit(3);
}

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.onopen = resolve;
  socket.onerror = reject;
});
let id = 0;
const pending = new Map();
socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    pending.get(message.id)(message);
    pending.delete(message.id);
  }
};
const send = (method, params = {}) =>
  new Promise((resolve) => {
    id += 1;
    pending.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
  if (result.result?.exceptionDetails) throw new Error(result.result.exceptionDetails.exception?.description ?? result.result.exceptionDetails.text);
  return result.result?.result?.value;
};

const KEYS = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ArrowDown: 40, ArrowUp: 38 };
async function key(spec) {
  const parts = spec.split('+');
  const name = parts.pop();
  const modifiers = parts.reduce((sum, part) => sum | ({ alt: 1, ctrl: 2, meta: 4, shift: 8 }[part.toLowerCase()] ?? 0), 0);
  const code = KEYS[name] ?? name.toUpperCase().charCodeAt(0);
  const base = { modifiers, windowsVirtualKeyCode: code, key: name.length === 1 ? name : name, code: name.length === 1 ? (/\d/.test(name) ? `Digit${name}` : `Key${name.toUpperCase()}`) : name };
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  if (name.length === 1 && modifiers === 0) await send('Input.dispatchKeyEvent', { type: 'char', text: name, ...base });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

try {
  if (command === 'eval') console.log(JSON.stringify(await evaluate(rest[0]), null, 2));
  else if (command === 'shot') {
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(rest[0], Buffer.from(shot.result.data, 'base64'));
    console.log(rest[0]);
  } else if (command === 'keys') await send('Input.insertText', { text: rest[0] });
  else if (command === 'key') await key(rest[0]);
  else if (command === 'click') {
    const spec = rest[0];
    const found = await evaluate(`(() => {
      const spec = ${JSON.stringify(spec)};
      const all = [...document.querySelectorAll('button, a, [role="button"], [role="tab"], [role="menuitem"], [role="option"]')];
      const el = spec.startsWith('text:') ? all.find((node) => node.textContent.trim() === spec.slice(5)) ?? all.find((node) => node.textContent.trim().includes(spec.slice(5))) : document.querySelector(spec);
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const box = el.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2, text: el.textContent.trim().slice(0, 60) };
    })()`);
    if (!found) throw new Error(`Nothing matches ${spec}.`);
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: found.x, y: found.y, button: 'left', clickCount: 1 });
    console.log(`clicked ${found.text}`);
  } else throw new Error(`Unknown command ${command}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
socket.close();
