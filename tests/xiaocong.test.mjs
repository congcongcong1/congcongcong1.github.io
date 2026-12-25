import test from 'node:test';
import assert from 'node:assert/strict';
import https from 'node:https';
import { PassThrough } from 'node:stream';
import { once } from 'node:events';
import server from '../worker/fc/index.js';

const origin = 'https://zicongluo.cn';
const env = { AI_PROVIDER: 'responses', RESPONSES_API_KEY: 'test-secret',
  RESPONSES_BASE_URL: 'https://example.invalid/v1/', RESPONSES_MODEL: 'test-model',
  KIMI_API_KEY: 'old-secret', MODEL: 'old-model', OSS_AK_ID: '', OSS_AK_SECRET: '', RATE_LIMIT_PER_MIN: '12' };
const body = { model: 'bad', base_url: 'https://bad.invalid', messages: [
  { role: 'system', content: 'bad-instruction' }, { role: 'assistant', content: 'hello' },
  { role: 'user', content: [{ type: 'text', text: '你好' }, { type: 'image_url', image_url: { url: 'data:image/png;base64,AA==' } }] },
], context: { scope: 'current-page', passages: [{title: '课件', url: '/library/demo/', text: '站内摘录测试'}] } };

test.before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
});
test.after(() => server.close());

async function chat(t, frames, status = 200, overrides = {}) {
  Object.assign(process.env, env, overrides);
  let sent;
  t.mock.method(https, 'request', (options, callback) => {
    const request = new PassThrough();
    let data = '';
    request.on('data', chunk => { data += chunk; });
    request.on('end', () => {
      sent = { options, payload: JSON.parse(data) };
      const up = new PassThrough();
      up.statusCode = status;
      callback(up);
      for (const byte of Buffer.from(frames)) up.write(Buffer.from([byte]));
      up.end();
    });
    return request;
  });
  const res = await fetch(`http://127.0.0.1:${server.address().port}/`, {
    method: 'POST', headers: { origin }, body: JSON.stringify(body),
  });
  const text = await res.text();
  assert.doesNotMatch(text, /test-secret|old-secret|bad-instruction/);
  return { sent, text, status: res.status };
}

test('Responses: fixed destination, server instructions, images, and only public text streamed', async t => {
  const { sent: {options, payload}, text } = await chat(t,
    'data: {"type":"response.created","metadata":"test-secret"}\r\n\r\n' +
    'data: {"type":"response.output_text.delta","delta":"你好"}\n\n' +
    'data: {"type":"response.completed"}\n\n');
  assert.equal(options.hostname, 'example.invalid');
  assert.equal(options.path, '/v1/responses');
  assert.equal(options.headers.Authorization, 'Bearer test-secret');
  assert.equal(payload.model, 'test-model');
  assert.equal(payload.max_output_tokens, 1024);
  assert.equal(payload.store, false);
  assert.match(payload.instructions, /站内摘录测试/);
  assert.doesNotMatch(JSON.stringify(payload), /bad-instruction|test-secret/);
  assert.deepEqual(payload.input[1].content[1], { type: 'input_image', image_url: 'data:image/png;base64,AA==' });
  assert.equal(text, 'data: {"choices":[{"delta":{"content":"你好"}}]}\n\ndata: [DONE]\n\n');
});

test('HTTP upstream error never exposes details', async t => {
  assert.equal((await chat(t, 'invalid key: test-secret', 401)).status, 502);
});
test('stream failure is not presented as a completed reply', async t => {
  const { text } = await chat(t, 'data: {"type":"response.failed","error":"test-secret"}\n\n');
  assert.doesNotMatch(text, /DONE/);
  assert.match(text, /error/);
});
test('an interrupted stream never emits a success marker', async t => {
  const { text } = await chat(t, 'data: {"type":"response.output_text.delta","delta":"半句话"}\n\n');
  assert.match(text, /半句话/);
  assert.match(text, /error/);
  assert.doesNotMatch(text, /DONE/);
});
test('missing Responses credential never falls back to the Kimi key', async t => {
  const result = await chat(t, '', 200, { RESPONSES_API_KEY: '' });
  assert.equal(result.sent, undefined);
  assert.equal(result.status, 503);
});
test('refuse plaintext upstream without sending either key', async t => {
  const result = await chat(t, '', 200, { RESPONSES_BASE_URL: 'http://example.invalid/v1' });
  assert.equal(result.sent, undefined);
  assert.equal(result.status, 503);
});
test('default Kimi path still works without disclosing reasoning', async t => {
  const { sent, text } = await chat(t, 'data: {"choices":[{"delta":{"reasoning_content":"old-secret","content":"好"}}]}\n\ndata: [DONE]\n\n', 200, { AI_PROVIDER: '' });
  assert.equal(sent.options.hostname, 'api.kimi.com');
  assert.equal(sent.options.headers.Authorization, 'Bearer old-secret');
  assert.equal(sent.payload.model, 'old-model');
  assert.match(text, /好/);
  assert.match(text, /DONE/);
});

test('chat admits three calls per IP and fifteen per instance in any 60 seconds', async t => {
  process.env.RATE_LIMIT_PER_MIN = '3';
  process.env.GLOBAL_RATE_LIMIT_PER_MIN = '15';
  let now = Date.now() + 61000;
  t.mock.method(Date, 'now', () => now);
  async function call(ip) {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/`, {
      method: 'POST', headers: {origin, 'x-forwarded-for': `192.0.2.${ip}`}, body: '{}',
    });
    await res.text();
    return res.status;
  }
  // Malformed bodies stop at validation (400) without using a model.
  for (let i = 0; i < 3; i++) assert.equal(await call(1), 400);
  assert.equal(await call(1), 429);
  for (let i = 3; i < 15; i++) assert.equal(await call(1 + Math.floor(i / 3)), 400);
  assert.equal(await call(6), 429);
  now += 21000;
  assert.equal(await call(1), 429);
  now += 39000;
  assert.equal(await call(1), 400);
});
