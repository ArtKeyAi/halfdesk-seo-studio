// How SEO Studio's scripts reach a service: through Halfdesk's connection helper (services.mjs, copied from the kit),
// by MCP sign-in or by key, whichever the person connected. Outside Halfdesk (the tests, a script run by hand) the
// helper answers null, so the keys come from the environment. The dev kit's placeholder keys count as unset.
import { connect } from './services.mjs';

export const real = (value) => {
  const text = String(value ?? '').trim();
  return text && !text.startsWith('dev-placeholder-') ? text : '';
};

/**
 * The service's connection: `{ via: 'mcp', call }` when it's connected by sign-in, or `{ via: 'key', keys }` with each
 * of `names` ('' when unset). Null when it isn't connected (with `wait: false`, or the person chose Later) or a key in
 * `required` is missing. With `wait` (the default), Halfdesk pauses the run and asks the person to connect it first.
 */
export async function service(id, names, { wait = true, required = names } = {}) {
  const connection = await connect(id, { wait });
  if (connection?.via === 'mcp') return connection;
  const keys = Object.fromEntries(names.map((name) => [name, real(connection?.keys?.[name] ?? process.env[name])]));
  return required.every((name) => keys[name]) ? { service: id, via: 'key', keys } : null;
}

/** An MCP tool's result as data: its structured content, or its text parsed as JSON (or the text itself). */
export function resultData(result) {
  if (result?.structuredContent !== undefined) return result.structuredContent;
  const text = (result?.content ?? []).map((part) => part.text ?? '').join('');
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
