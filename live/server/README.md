# 育见知微 · DeepSeek 与单教师双端同步

## AI 配置

Mac 用户可直接使用上级目录中的「启动育见知微.command」。手动部署时，在 server 目录将 `.env.example` 复制为 `.env`，文件权限设为 600。填写随机服务口令 `YJ_TOKEN`、`DEEPSEEK_API_KEY`，设置 `AI_ENABLED=true`，执行 `node server.js`。也可以通过环境变量注入，环境变量优先。更换配置后重启进程。密钥和班级数据均不可打包或置于静态文件目录。

调用 [DeepSeek 对话接口](https://api-docs.deepseek.com/zh-cn/) 并使用 [JSON 输出](https://api-docs.deepseek.com/zh-cn/guides/json_mode/)。默认模型 `deepseek-flash`，也可设置 `DEEPSEEK_MODEL=deepseek-v4-pro`。固定上游地址，浏览器不接触上游密钥。默认超时 15 秒，单教师实例每分钟最多 6 次，滚动 24 小时最多 60 次，最多同时处理 2 个请求。请求计数保存在进程内，重启会清零。可在配置文件调整限额。密钥空缺或关闭 AI 时仍可使用其他功能。

`GET /api/ai/status` 检查配置。五个业务接口都用 POST，路径分别是 `/api/ai/organize`、`/api/ai/clues`、`/api/ai/insights`、`/api/ai/plans` 和 `/api/ai/review`。使用同一个服务口令鉴权。AI 接口只处理本次预览提交的片段，无需启用班级同步，不读取服务器班级文件。浏览器负责核对学生归属、引用与本地版本，后端校验字段、临时编号和跨日依据。该单用户模式不适合作为多教师共享服务。避免记录请求头与请求正文。

使用临时配置运行 `node --test server/*.test.js qa/*.test.cjs` 时请位于项目根目录。macOS 可在根目录执行 `swiftc qa/render-ai.swift -o qa/render-ai`，再执行 `node qa/ai-wk.cjs`。测试使用独立存储区、临时端口和模拟模型，不会产生 DeepSeek 费用。


适用于一位教师的一份班级资料。手机和电脑共用同一站点、同一口令。两份 HTML 可以单独打开，跨设备同步需要从服务地址打开。

## 本机试用

使用 Node.js 22 或 24，无需安装依赖。在 `server/` 目录执行以下命令，先确认相邻的 `../release/` 中有 `育见知微-手机端.html` 和 `育见知微-电脑端.html`。

```sh
node --test *.test.js
read -rs YJ_TOKEN
export YJ_TOKEN
node server.js
```

在 `read` 等待时粘贴由密码管理器生成的长随机口令并回车。建议用 32 个随机字节的十六进制表示。服务要求至少 32 个字符，支持字母、数字和 Bearer 允许的符号。请勿把口令写进源码、网址、二维码或日志。使用完毕按 Ctrl+C 停止服务，并执行 `unset YJ_TOKEN`。

在本机浏览器分别打开 [电脑端](http://127.0.0.1:8787/desktop) 和 [手机端](http://127.0.0.1:8787/mobile)。这两个回环链接仅供服务器本机使用。自动化测试使用临时目录、随机口令、虚构数据和临时回环端口。

## 私有 HTTPS 部署

1. 保持目录结构，将 `YJ_TOKEN` 通过服务器私密环境变量注入。用 `YJ_ORIGIN` 指定两端共同访问的 HTTPS 来源，例如 `https://teacher.example.org`，不带路径。可用 `YJ_PORT` 更改默认端口 8787。
2. 将 `YJ_DATA_DIR` 指向专用、持久且仅服务账号可访问的目录。默认文件是 `server/data/class.json`。文件存放明文，请保护磁盘和备份。每个数据目录只运行一个 Node 进程，禁用多副本和集群模式。
3. 同机 HTTPS 反向代理只转发 `/mobile`、`/desktop`、`/api/class` 和 `/api/ai/` 下的上述接口到 `http://127.0.0.1:8787`。保留原始 Host（含非默认端口）、Origin 和 Authorization。允许至少 4 MiB 的请求体，关闭缓存和敏感请求日志。勿开放目录浏览或额外静态文件路径。
4. 在受控网络中，iPhone 访问私有域名下的 `/mobile`，Mac 访问同一域名下的 `/desktop`。分别进入班级同步，输入同一口令。网页本身可直接访问，口令保护班级数据读写。更换口令时更新环境变量并重启服务。

## 同步约定

- 所有数据和 AI 接口均需 `Authorization: Bearer <口令>`。仅允许同源浏览器请求。
- `GET /api/class` 返回 `{"revision":0,"data":null}` 表示首次使用。写入后返回最新版本和完整班级对象。
- `PUT /api/class` 提交 `application/json`，形如 `{"revision":0,"data":{}}`。每次替换整个对象，成功返回 `{"revision":1}`。服务器先写同目录临时文件再原子替换。
- 版本不一致返回 409 和当前版本。先备份本地改动，再读取远端并核对，避免覆盖另一端。服务不自动合并数据。
- 401 表示口令无效，403 表示来源或主机不符，413 表示超过 4 MiB，500 表示存储异常。遇到存储异常时先备份现有文件并检查格式及权限。
