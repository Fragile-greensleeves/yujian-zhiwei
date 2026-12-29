# 育见 · 知微

班主任可以在手机上随手记下课堂片段，在电脑上对照不同日期的观察，和孩子核对想法，再安排一次跟进。两端共用同一份班级档案。

[打开手机端](https://8.148.220.113/m) · [打开电脑端](https://8.148.220.113/pc) · [扫码体验](#在线体验) · [获取工程](#获取工程)

**线上班级免登录，所有访客都能查看和修改记录。请只使用虚构材料。** 确认发送后会使用站点的 DeepSeek 额度。

## AI 发现成长亮点

一次讲数学题，一次教同桌折纸。把三天的观察放在一起，DeepSeek 从中找到了一个共同点——小城**两次都用草图帮助同桌理解**。

| 手机端 · 最近记录 | AI 发现与五分钟练习 | 原始记录与提问 |
| :---: | :---: | :---: |
| [<img src="docs/screenshots/m-home.png" width="260" alt="手机首页，展示今日跟进、最近记录和 AI 发现成长亮点入口">](docs/screenshots/m-home.png) | [<img src="docs/screenshots/m-growth.png" width="260" alt="DeepSeek 建议让小城用图说明步骤，留意他如何回应同桌的疑问">](docs/screenshots/m-growth.png) | [<img src="docs/screenshots/m-archive.png" width="260" alt="两条跨日原始记录，高亮草图、虚线和箭头，并给出向小城提问的建议">](docs/screenshots/m-archive.png) |

> 下次可以给小城五分钟，请他把一道题或一个折纸步骤画出来。如果同桌没看懂，留意他会不会主动添上标记或箭头。

截图使用工程自带的虚构班级，展示一次真实的 DeepSeek 分析。点击图片可查看大图。

## 电脑端

### 特质洞察

老师在手机上采纳发现后，可以在电脑上展开两条原始记录，核对高亮的原文，再问小城「画草图时，你最先想标出什么？」这条发现会保留为待核实的建议。

![电脑端小城的特质洞察，完整展示成长建议、两条观察原文和学生说法核对入口](docs/screenshots/pc-archive.png)

### 今日工作台

查看当天的跟进安排和最近记录，也能看到近期记录较少的学生。右下角的桌宠「小叶」可以拖动，会随 AI 的工作状态改变动作。

![电脑端今日工作台，展示班级日程、近期观察、成长提示和桌宠小叶](docs/screenshots/pc-home.png)

<details>
<summary>查看电脑端的 AI 分析弹窗和小叶发现亮点时的动作</summary>

![电脑端 AI 发现成长亮点，老师可以检查材料或采纳发现，右下角的小叶亮起星星](docs/screenshots/pc-growth.png)

</details>

## 在线体验

| 手机端 | 电脑端 |
| :---: | :---: |
| [<img src="docs/qr/m.png" alt="手机端二维码" width="172">](https://8.148.220.113/m) | [<img src="docs/qr/pc.png" alt="电脑端二维码" width="172">](https://8.148.220.113/pc) |
| [https://8.148.220.113/m](https://8.148.220.113/m) | [https://8.148.220.113/pc](https://8.148.220.113/pc) |

两个入口共用同一班级，其他访客也可以修改或删除记录。请勿填写真实学生信息。

想快速体验，可以点 **AI 发现成长亮点**，选小城、小溪或小雨，勾选不同日期的观察。先看值得探索的方向、五分钟尝试和可观察的行为，再展开核对原文。

## 获取工程

[下载完整工程 ZIP](https://github.com/Fragile-greensleeves/yujian-zhiwei/releases/latest/download/yujian-zhiwei-ecs-deepseek.zip) · [查看发布记录](https://github.com/Fragile-greensleeves/yujian-zhiwei/releases) · [阿里云部署说明](cloud/ecs/README.md)

包含手机端、电脑端、可拖动桌宠「小叶」、SQLite 同步服务、五项 DeepSeek 功能、原始素材及预构建文件。默认在本机独立运行，不会读写线上班级。工程不含 API 密钥、证书私钥或线上数据库。

## 1. 在 Mac 上启动

1. 克隆仓库或将 ZIP 解压到可写目录，安装 [Node.js 24](https://nodejs.org/)。
2. 双击根目录的 **启动双端.command**。也可以在解压后的工程目录打开终端，执行 `npm start` 或 `node scripts/start.cjs`。启动已构建版本不需要 npm ci、Python、Nginx 或云账号。
3. 浏览器打开 [手机端](http://127.0.0.1:8790/m) 和 [电脑端](http://127.0.0.1:8790/pc)。第一次启动会自动生成班级。保持终端开启，按 Control + C 停止。

如端口被占用，在 Mac 上使用 `PORT=8791 npm start`，以终端打印的地址为准。请通过本地服务访问，双击 HTML 无法加载同步接口和图片。127.0.0.1 只供运行服务的电脑访问，iPhone 请使用上方线上入口或自己部署的 HTTPS 地址。

## 2. 启用真实 DeepSeek

将根目录的 `ai.env.example` 复制为同一目录下的 `ai.env`，在文本编辑器中填入 `DEEPSEEK_API_KEY=` 后面的值，保存并重启。原来已经配置过本地版时，可从自己的配置文件中仅复制这一项。避免把密钥放进网页、截图、Git 或分享包。不要直接改 cloud/ 或 live/server/ 下的其他模板。

没有密钥时可使用记录、档案和同步，五个 AI 按钮不会返回模拟结果。设置中的 DeepSeek 状态仅表示服务配置可用，实际分析需要联网、有效密钥和可用余额。默认模型为 deepseek-flash，共享服务每 24 小时最多尝试 60 次。测试脚本使用受控返回值，不会扣费。

## 3. 验证主要功能

| 功能 | 操作 |
| --- | --- |
| 双端同步 | 在手机端新增一条虚构记录，等待“已同步”。电脑端保持前台并退出编辑，约 3 秒后检查更新。 |
| 整理记录 | 记一条 → 关联学生并输入事实 → AI 整理 → 核对后带回编辑。 |
| 发现成长亮点 | 首页 → AI 发现成长亮点 → 小城、小溪或小雨 → 选两天以上的记录。 |
| 深入分析 | 采纳发现后，在学生的特质洞察中点 AI 深入分析。可展开详细分析和原文。 |
| 生成活动 | 核对学生自己的话和老师的理解，进入培养方案生成活动。 |
| 跟进复盘 | 进入已完成的跟进，补充实际反馈后点 AI 复盘。 |

班级有 48 位虚构学生、55 条观察、4 项日程。三位近期学生各有 3 天的材料。首次启动会按当日平移样例日期，后续保留用户修改。AI 建议包含可探索的方向、五分钟尝试和具体观察点。真实模型每次措辞可能不同。

本地数据在 `.local/ecs/`。停止服务后备份整个目录即可保留进度。如需重新生成样例，停服后把原目录移到其他位置再启动。不要分享自己的数据库、密钥和私有班级备份。

## 4. 从源码构建

预构建版本可直接执行 `npm run test:quick`。若要重新构建，在 Node.js 24 之外还需要 Python 3.9+ 和提供 cwebp 的 WebP 工具。Mac 已安装 Homebrew 时可使用 `brew install webp`。建议使用与打包机器一致的工具版本，详见 docs/BUILD.txt。

```sh
npm run build:ecs
npm run test:quick
npm start
```

`npm run build:ecs` 依次处理 live、cloud、cloud/ecs，最终产物在 `cloud/dist/ecs/`。旧的构建中间件也保留在工程中。修改网页、AI 或服务器源码后重新构建并重启。要执行包括旧版存储在内的完整测试，先执行 `npm ci`，再执行 `npm test` 和 `npm run test:ecs`。

| 目录 | 用途 |
| --- | --- |
| live/ | 双端界面、48 个头像、插画、桌宠和成长流程源码 |
| cloud/ | 构建器、移动设备外框、双端同步及兼容旧版本的模块 |
| cloud/ecs/ | 当前版构建器、AI 前端、SQLite 服务、Nginx、systemd 及证书续签配置 |
| cloud/functions/yj-web/ai.js | 当前 DeepSeek 接口、提示词、输入与引用校验 |
| cloud/dist/ecs/ | 已构建的服务器端与网页发布文件 |
| scripts/ | 本地启动、样例生成、复现测试和二维码脚本 |

## 5. 部署到新服务器

在新服务器上复现请阅读 [阿里云部署说明](cloud/ecs/README.md)。旧版的 `npm run start:legacy`、[腾讯云说明](docs/cloudbase.md) 和 [单教师版本](live/README.md) 仅供兼容历史环境。默认启动使用阿里云版代码。
