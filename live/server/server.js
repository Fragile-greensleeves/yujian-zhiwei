'use strict';

// One teacher, one process, one JSON file. No runtime dependencies.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID, timingSafeEqual } = require('node:crypto');

const MAX_BYTES = 4 * 1024 * 1024;
const pages = new Map([
  ['/mobile', '育见知微-手机端.html'],
  ['/desktop', '育见知微-电脑端.html']
]);
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const validRevision = value => Number.isSafeInteger(value) && value >= 0;

function readState(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return { revision: 0, data: null };
    throw error;
  }
  const state = JSON.parse(raw);
  if (!isObject(state) || !validRevision(state.revision) || !isObject(state.data)) {
    throw new Error('存储格式异常');
  }
  return { revision: state.revision, data: state.data };
}

function atomicSave(file, contents) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const fd = fs.openSync(tmp, 'wx', 0o600);
  try {
    try {
      fs.writeFileSync(fd, contents, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmp, file);
  } catch (error) {
    try { fs.unlinkSync(tmp); } catch {}
    throw error;
  }
}

function parseOrigin(origin) {
  if (!origin) return null;
  try {
    const url = new URL(origin);
    if (url.protocol === 'https:' && url.pathname === '/' && !url.username && !url.password &&
        !url.search && !url.hash) return url;
  } catch {}
  throw new Error('YJ_ORIGIN 请填写 HTTPS 站点来源，不含路径或用户信息。');
}

function createServer({ token, origin, env = process.env, request, dataDir = path.join(__dirname, 'data'),
                        releaseDir = path.resolve(__dirname, '../release') } = {}) {
  if (typeof token !== 'string' || !/^[a-zA-Z0-9._~+/-]{32,512}={0,2}$/.test(token)) {
    throw new Error('请通过 YJ_TOKEN 配置至少 32 个字符的随机 Bearer 口令。');
  }
  const ai = require('./ai').createAI(env, request);
  const expected = Buffer.from(token);
  const external = parseOrigin(origin);
  const file = path.resolve(dataDir, 'class.json');

  async function handle(req, res) {
    const send = (status, payload) => {
      const body = JSON.stringify(payload);
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(body);
    };
    const fail = (status, error) => send(status, { error });
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");

    const host = (req.headers.host || '').toLowerCase();
    const allowed = external ? [external.host] : ['localhost', '127.0.0.1'].map(
      name => name + (req.socket.localPort === 80 ? '' : ':' + req.socket.localPort)
    );
    if (!allowed.includes(host)) return fail(403, '请求主机与服务配置不符。');

    // Fixed names only. Never translate a request path into a filesystem path.
    const route = req.url.split('?', 1)[0];
    if (pages.has(route)) {
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Allow', 'GET, HEAD');
        return fail(405, '页面仅支持 GET 或 HEAD。');
      }
      let bytes;
      try {
        bytes = await fs.promises.readFile(path.join(releaseDir, pages.get(route)));
      } catch {
        return fail(503, '未能读取对应页面，请检查 release 目录。');
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': bytes.length });
      return res.end(req.method === 'HEAD' ? undefined : bytes);
    }
    const stage = /^\/api\/ai\/(status|organize|clues|insights|plans|review)$/.exec(route)?.[1];
    if (!stage && route !== '/api/class') return fail(404, '没有此地址。');

    const claimed = req.headers.origin;
    const site = req.headers['sec-fetch-site'];
    if ((claimed !== undefined && claimed !== (external?.origin || 'http://' + host)) ||
        (site && site !== 'same-origin' && site !== 'none')) {
      return fail(403, '仅接受本站请求。');
    }
    if (stage && req.method !== (stage === 'status' ? 'GET' : 'POST')) return fail(405, '请求方式不正确。');
    if (!stage && !['GET', 'PUT'].includes(req.method)) {
      res.setHeader('Allow', 'GET, PUT');
      return fail(405, '同步仅支持 GET 或 PUT。');
    }
    const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || '');
    const actual = Buffer.from(match?.[1] || '');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      res.setHeader('WWW-Authenticate', 'Bearer');
      return fail(401, '请输入有效的服务口令。');
    }
    if (stage === 'status') return ai(stage, null, res, send);
    if (req.method === 'GET') return send(200, readState(file));

    if ((req.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
      return fail(415, '请使用 application/json。');
    }
    const limit = stage ? 65536 : MAX_BYTES;
    function tooLarge() {
      res.setHeader('Connection', 'close');
      return fail(413, stage ? 'AI 材料过长，请精简。' : '同步数据超过 4 MiB。');
    }
    if (Number(req.headers['content-length']) > limit) return tooLarge();
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) return tooLarge();
      chunks.push(chunk);
    }
    let body;
    try {
      body = JSON.parse(new TextDecoder('utf8', { fatal: true }).decode(Buffer.concat(chunks)));
    } catch {
      return fail(400, '请提交有效的 UTF-8 JSON。');
    }
    if (stage) return ai(stage, body, res, send);
    if (!isObject(body) || !validRevision(body.revision) || !isObject(body.data)) {
      return fail(400, 'revision 应为非负安全整数，data 应为对象。');
    }
    // Do not await between compare and rename. Concurrent requests on this process
    // can finish reading their bodies in any order, but only one can commit a version.
    const current = readState(file);
    if (body.revision !== current.revision) {
      return send(409, { error: '另一端已更新，请先读取最新数据。', revision: current.revision });
    }
    const revision = current.revision + 1;
    if (!validRevision(revision)) return fail(507, '版本号已达上限。');
    let encoded;
    try { encoded = JSON.stringify({ revision, data: body.data }); }
    catch { return fail(400, '同步数据嵌套过深。'); }
    atomicSave(file, encoded);
    return send(200, { revision });
  }

  const server = http.createServer({ requestTimeout: 30000, headersTimeout: 10000 }, (req, res) => {
    handle(req, res).catch(() => {
      if (res.headersSent || res.destroyed) return res.destroy();
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '无法读取或保存数据，请检查存储文件和目录权限。' }));
    });
  });
  server.maxConnections = 32;
  return server;
}

module.exports = { createServer };

if (require.main === module) {
  try {
    const config = path.join(__dirname, '.env');
    if (fs.existsSync(config)) process.loadEnvFile(config);
    const port = Number(process.env.YJ_PORT || 8787);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('YJ_PORT 无效。');
    const server = createServer({
      token: process.env.YJ_TOKEN,
      origin: process.env.YJ_ORIGIN,
      dataDir: process.env.YJ_DATA_DIR || undefined
    });
    server.once('error', () => {
      console.error('启动失败，请检查监听端口和权限。');
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => {
      console.log('育见知微已在 127.0.0.1:' + port + ' 监听。');
    });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
