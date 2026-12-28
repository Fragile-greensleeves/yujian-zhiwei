'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { createServer } = require('./server.js');

const randomToken = () => randomBytes(32).toString('hex');
async function fixture(t, origin) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'yj-test-'));
  const dataDir = path.join(base, 'test-data');
  const file = path.join(dataDir, 'class.json');
  const releaseDir = path.join(base, 'release');
  const token = randomToken();
  let server, port;
  async function close() {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
  }
  t.after(async () => {
    await close();
    fs.rmSync(base, { recursive: true, force: true });
  });
  fs.mkdirSync(releaseDir);
  fs.writeFileSync(path.join(releaseDir, '育见知微-手机端.html'), '手机页面');
  fs.writeFileSync(path.join(releaseDir, '育见知微-电脑端.html'), '电脑页面');
  fs.writeFileSync(path.join(releaseDir, 'private.txt'), '不可公开的测试内容');
  async function restart() {
    await close();
    server = createServer({ token, dataDir, releaseDir, origin });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    port = server.address().port;
  }
  await restart();
  function request(method = 'GET', route = '/api/class', body, options = {}) {
    const headers = { 'Content-Type': 'application/json; charset=utf-8', ...options.headers };
    if (!options.anonymous) headers.Authorization = 'Bearer ' + (options.token || token);
    return new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, path: route, headers, method, agent: false }, res => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', chunk => { text += chunk; });
        res.on('error', reject);
        res.on('end', () => {
          try {
            assert.ok(!text.includes(token));
            assert.equal(res.headers['access-control-allow-origin'], undefined);
            assert.equal(res.headers['cache-control'], 'no-store');
            const json = text && res.headers['content-type'].startsWith('application/json') ?
              JSON.parse(text) : null;
            if (res.statusCode >= 400) assert.ok(json.error);
            resolve({ status: res.statusCode, text, json });
          } catch (error) { reject(error); }
        });
      });
      req.on('error', reject);
      req.end(typeof body === 'string' ? body : JSON.stringify(body));
    });
  }
  const put = (data, revision = 0) => request('PUT', '/api/class', { revision, data });
  return { request, put, restart, file, dataDir, releaseDir, url: 'http://127.0.0.1:' + port };
}

test('启动配置拒绝空口令、短口令和非 HTTPS 反代来源', () => {
  assert.throws(() => createServer(), /YJ_TOKEN/);
  assert.throws(() => createServer({ token: 'short' }), /YJ_TOKEN/);
  assert.throws(() => createServer({ token: randomToken(), origin: 'http://test.invalid' }), /YJ_ORIGIN/);
});

test('手机与电脑分开提供，其他文件和未授权路由不可读取', async t => {
  const { request, releaseDir } = await fixture(t);
  const get = route => request('GET', route, undefined, { anonymous: true });
  assert.equal((await get('/mobile')).text, '手机页面');
  assert.equal((await get('/desktop')).text, '电脑页面');
  assert.equal((await request('HEAD', '/desktop')).text, '');
  for (const route of ['/', '/desktop/', '/private.txt', '/release/private.txt', '/data/class.json',
                       '/server.js', '/mobile/../private.txt', '/mobile%2F..%2Fprivate.txt', '/api/other']) {
    assert.equal((await get(route)).status, 404);
  }
  assert.equal((await request('PUT', '/mobile')).status, 405);
  fs.unlinkSync(path.join(releaseDir, '育见知微-手机端.html'));
  assert.equal((await get('/mobile')).status, 503);
});

test('读写均需 Bearer，拒绝跨站来源且禁止仅凭 URL 口令访问', async t => {
  const { request, url } = await fixture(t);
  for (const method of ['GET', 'PUT']) {
    const send = (options, route = '/api/class') => request(method, route, undefined, options);
    assert.equal((await send({ anonymous: true }, '/api/class?token=unused')).status, 401);
    assert.equal((await send({ token: randomToken() })).status, 401);
    assert.equal((await send({ headers: { Origin: 'https://other.invalid' } })).status, 403);
    assert.equal((await send({ headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
    assert.equal((await send({ headers: { Host: 'other.invalid' } })).status, 403);
  }
  assert.equal((await request('OPTIONS')).status, 405);
  assert.equal((await request('GET', '/api/class', undefined, { headers: { Origin: url } })).status, 200);
});

test('HTTPS 反向代理按配置匹配来源，所有网络请求仍发往本地回环', async t => {
  const origin = 'https://private.invalid';
  const { request } = await fixture(t, origin);
  const save = value => request('PUT', '/api/class', { revision: 0, data: {} },
    { headers: { Host: 'private.invalid', Origin: value } });
  assert.equal((await save('https://other.invalid')).status, 403);
  assert.equal((await save(origin)).status, 200);
});

test('空状态、写入、读回、冲突、重启及文件落盘', async t => {
  const { request, put, restart, dataDir, file } = await fixture(t);
  assert.deepEqual((await request()).json, { revision: 0, data: null });
  const data = { notes: [{ name: '测试甲', text: '今日绘画' }], tasks: [] };
  assert.deepEqual((await put(data)).json, { revision: 1 });
  const conflict = await put({ changed: true });
  assert.equal(conflict.status, 409);
  assert.equal(conflict.json.revision, 1);
  await restart();
  assert.deepEqual((await request()).json, { revision: 1, data });
  assert.deepEqual((await put({ next: true }, 1)).json, { revision: 2 });
  assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { revision: 2, data: { next: true } });
  assert.deepEqual(fs.readdirSync(dataDir), ['class.json']);
  if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o077, 0);
});

test('两端同时提交同一版本，只有一端能成功', async t => {
  const { request, put } = await fixture(t);
  const results = await Promise.all([put({ side: 'A' }), put({ side: 'B' })]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  assert.deepEqual((await request()).json, { revision: 1, data: { side: results[0].status === 200 ? 'A' : 'B' } });
});

test('拒绝非法 JSON、错误结构、类型及过大请求，旧版本不变', async t => {
  const { request, put } = await fixture(t);
  const send = (body, headers) => request('PUT', '/api/class', body, { headers });
  await put({ saved: true });
  for (const body of ['{', 'null', [], {}, { revision: 1, data: [] }, { revision: 1, data: null },
                      { revision: -1, data: {} }, { revision: '1', data: {} }, { revision: 1.5, data: {} }]) {
    assert.equal((await send(body)).status, 400);
  }
  assert.equal((await send('{}', { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await send('', { 'Content-Length': 4194305 })).status, 413);
  assert.deepEqual((await request()).json, { revision: 1, data: { saved: true } });
});

test('损坏的存储文件拒绝覆盖', async t => {
  const { request, put, file, dataDir } = await fixture(t);
  fs.mkdirSync(dataDir);
  fs.writeFileSync(file, 'bad-json');
  assert.equal((await request()).status, 500);
  assert.equal((await put({})).status, 500);
  assert.equal(fs.readFileSync(file, 'utf8'), 'bad-json');
});
