import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, render, extractResult, shortName, emptyState, STALE_MS } from '../scripts/lib/state.mjs';

const T = 1_000_000;
const tool = n => `mcp__plugin_kariz_kariz__${n}`;

test('shortName strips the plugin MCP prefix', () => {
  assert.equal(shortName(tool('kariz_wait')), 'kariz_wait');
  assert.equal(shortName('kariz_wait'), 'kariz_wait');
});

test('extractResult reads the real shape: tool_response is an array of text content blocks', () => {
  const o = { state: 'idle', events: [{ line: 'done' }], openNeeds: 1 };
  assert.deepEqual(extractResult([{ type: 'text', text: JSON.stringify(o) }]), o);
  assert.deepEqual(extractResult([{ type: 'text', text: '{"state":' }, { type: 'text', text: '"idle"}' }]), { state: 'idle' });
  assert.deepEqual(extractResult([o]), o); // a single already-parsed object
  assert.equal(extractResult([{ type: 'image' }, { type: 'text', text: 'not json' }]), null);
  assert.equal(extractResult([]), null);
});

test('extractResult reads a JSON string, a content array, an object, and gives null for garbage', () => {
  const o = { state: 'busy' };
  assert.deepEqual(extractResult(JSON.stringify(o)), o);
  assert.deepEqual(extractResult({ content: [{ type: 'text', text: JSON.stringify(o) }] }), o);
  assert.deepEqual(extractResult(o), o);
  assert.equal(extractResult('not json'), null);
  assert.equal(extractResult(undefined), null);
});

test('ask then wait then idle drives the line', () => {
  let s = apply(emptyState(), tool('kariz_session_new'), { role: 'workflow' }, { sessionId: 's1' }, T);
  s = apply(s, tool('kariz_ask'), { sessionId: 's1', message: 'secret text must not be kept' }, { turnId: 't' }, T + 1);
  assert.equal(render(s, T + 2), 'Kariz: workflow helper busy · started');
  s = apply(s, tool('kariz_wait'), { sessionId: 's1' }, { content: [{ type: 'text', text: JSON.stringify({ state: 'busy', events: [{ seq: 1, line: 'saved endpoint GET /orders' }] }) }] }, T + 3);
  assert.equal(render(s, T + 4), 'Kariz: workflow helper busy · saved endpoint GET /orders');
  s = apply(s, tool('kariz_wait'), { sessionId: 's1' }, { state: 'idle', events: [] }, T + 5);
  assert.equal(render(s, T + 6), 'Kariz: workflow helper idle');
  assert.ok(!JSON.stringify(s).includes('secret text'));
});

test('needs you and stopped show, spend never does', () => {
  let s = apply(emptyState(), tool('kariz_wait'), { sessionId: 's2' }, { state: 'stopped', openNeeds: 2, events: [], totalCostUsd: 12.5, credits: 99 }, T);
  const text = render(s, T + 1);
  assert.match(text, /needs you \(2\)/);
  assert.ok(!/12\.5|99|\$/.test(text));
  assert.ok(!JSON.stringify(s).includes('12.5'));
});

test('stale state and no state print nothing', () => {
  const s = apply(emptyState(), tool('kariz_ask'), { sessionId: 's3' }, {}, T);
  assert.equal(render(s, T + STALE_MS + 1), '');
  assert.equal(render(emptyState(), T), '');
});

test('hostile or unparsable input never throws and unsafe ids are ignored', () => {
  assert.deepEqual(apply(emptyState(), tool('kariz_wait'), { sessionId: '../../etc' }, 'x', T), emptyState());
  assert.doesNotThrow(() => apply(undefined, undefined, undefined, undefined));
  const s = apply(emptyState(), tool('kariz_wait'), { sessionId: 's4' }, { state: 'busy', events: [{ line: 'a\u0000b\nc'.padEnd(200, 'x') }] }, T);
  assert.ok(!/[\u0000\n]/.test(render(s, T + 1)));
  assert.ok(render(s, T + 1).length < 140);
});

test('a kariz_wait whose response is the real array shape updates the state', () => {
  const s = apply(emptyState(), tool('kariz_wait'), { sessionId: 'r1' }, [{ type: 'text', text: JSON.stringify({ state: 'busy', events: [{ line: 'saved endpoint' }], openNeeds: 2 }) }], T);
  assert.equal(render(s, T + 1), 'Kariz: helper busy · saved endpoint · needs you (2)');
});

test('several busy helpers are counted', () => {
  let s = apply(emptyState(), tool('kariz_ask'), { sessionId: 'a' }, {}, T);
  s = apply(s, tool('kariz_ask'), { sessionId: 'b' }, {}, T + 1);
  assert.match(render(s, T + 2), /^Kariz: 2 helpers busy/);
});
