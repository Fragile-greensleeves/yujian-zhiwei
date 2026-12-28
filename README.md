# 育见 · 知微

班主任可以随手记下学生的成长片段，回看不同日期的观察，安排后续活动并记录反馈。手机端提供 iPhone 外框和快捷记录，电脑端提供学生档案、日程和可拖动的桌宠「小叶」。

## 线上入口

| 手机端 | 电脑端 |
| :---: | :---: |
| [<img src="docs/qr/m.png" width="184" alt="手机端二维码">](https://hot-unicorn-d7g24kz7lc00aa452-1458350181.tcloudbaseapp.com/m/) | [<img src="docs/qr/pc.png" width="184" alt="电脑端二维码">](https://hot-unicorn-d7g24kz7lc00aa452-1458350181.tcloudbaseapp.com/pc/) |
| [手机端原网址](https://hot-unicorn-d7g24kz7lc00aa452-1458350181.tcloudbaseapp.com/m/) | [电脑端原网址](https://hot-unicorn-d7g24kz7lc00aa452-1458350181.tcloudbaseapp.com/pc/) |

两个二维码直接打开腾讯云地址。任何持有链接的人都能修改共享班级，请勿录入真实学生资料。当前线上入口使用本地规则和模板，不消耗 DeepSeek 余额。

## 本地运行

准备 **Node.js 24（含 npm）和 Python 3.9 或更高版本**。首次安装依赖需联网。本地运行不需要腾讯云账号、付费 API 或原班级口令。

Mac 上可双击根目录的 `启动双端.command`。也可以在项目根目录执行以下命令。

```sh
npm ci
npm start
```

- [手机端](http://127.0.0.1:8790/m/) 和 [电脑端](http://127.0.0.1:8790/pc/) 都在本机浏览器中打开。手机端保留完整机身外框。
- 两个页面共用本机的 PGlite 数据库，与腾讯云隔离。保存后等待「已同步」。另一端在前台空闲时约每 6 秒检查一次更新。
- 可在一个窗口新增一条虚构记录，在另一个窗口查看、编辑，再回到第一个窗口确认。若两端同时修改会提示冲突，先导出备份再决定是否接收云端版本。
- 按 Control + C 退出。再次执行 `npm start` 可继续使用。需要备份时，停止服务后完整保存 `cloud/.local/`，其中包含数据库和对应密钥。不要将这个目录分享或提交。
- 本地端口被占用时可用 `PORT=8791 npm start`。要在另一台设备直接使用，请打开上面的线上地址，或部署自己的实例。

## 三种运行方式

| 用途 | 启动方式 | 数据和分析 |
| --- | --- | --- |
| 复现当前手机端和电脑端 | `npm start` | 本机共享数据，本地分析 |
| 独立部署到 CloudBase | [部署手册](docs/cloudbase.md) | 共享区和私有区分表存储，仅私有区可选配 DeepSeek |
| 运行单教师 DeepSeek 版本 | `npm run build` 后在 Mac 打开 `live/启动育见知微.command` | 使用自己的 API Key 和服务口令，详见 [私有服务说明](live/README.md) |

## 构建和测试

```sh
npm run build
npm test
```

`npm run build` 先将头像、插画、桌宠和交互逻辑打包进 `live/release`，再生成本机共享版 `cloud/static/m/index.html` 和 `cloud/static/pc/index.html`。共享版需要本地服务，不能直接双击 HTML 运行同步。

`npm test` 使用临时数据库与虚构材料，覆盖双端同步、并发冲突、编辑保护、重启持久化、旧数据迁移、服务端权限和五个 AI 环节。模型响应由测试代码提供，测试不向 DeepSeek 发送请求。

## 目录

| 路径 | 内容 |
| --- | --- |
| `live/` | 移动与桌面界面、成长档案、日程、桌宠、头像、背景和基础构建器 |
| `live/server/` | 单教师服务、DeepSeek 接口和测试 |
| `cloud/` | 当前双端构建器、手机外框、自动同步、本地运行器、数据库模板和部署配置 |
| `cloud/functions/yj-web/` | CloudBase HTTP 云函数、校验及加密模块 |
| `cloud/private/` | 独立私有班级入口 |
| `docs/qr/` | 两张直达二维码原图 |
| `scripts/qr.swift` | macOS 二维码生成与回读验证工具 |

### 重新生成二维码

在安装了 Swift 命令行工具的 Mac 上运行。部署到自己的地址后请相应更换网址。

```sh
swift scripts/qr.swift 'https://hot-unicorn-d7g24kz7lc00aa452-1458350181.tcloudbaseapp.com/m/' docs/qr/m.png
swift scripts/qr.swift 'https://hot-unicorn-d7g24kz7lc00aa452-1458350181.tcloudbaseapp.com/pc/' docs/qr/pc.png
```

工程不包含真实学生记录、已登录会话、云环境凭证、DeepSeek 密钥或私有班级口令。还原当前线上数据需要另行授权的数据备份。

