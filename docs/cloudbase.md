# 在新的腾讯云环境部署

以下步骤用于独立的新实例。若只需要复现界面和双端同步，使用根目录的 `npm start` 即可。云资源和模型服务可能按用量计费。

## 1. 准备配置

在 CloudBase 准备支持 PostgreSQL、HTTP 云函数和静态网站托管的环境。启用数据库 REST 访问，确认存在 `anon` 和 `authenticated` 角色。复制控制台中实际分配的站点和网关地址。

```sh
npm ci
cp cloud/.env.example cloud/.env
```

编辑 `cloud/.env`。不要提交这个文件。

| 变量 | 填写内容 |
| --- | --- |
| YJ_ENV_ID | 环境 ID |
| YJ_ORIGIN | 静态托管的 HTTPS 源地址，不带路径和末尾斜线 |
| YJ_GATEWAY | API 网关 HTTPS 源地址，如 `https://你的环境ID.api.intl.tcloudbasegateway.com`。请按实际地域填写 |
| YJ_PUBLISHABLE_KEY | 专用 Publishable Key，角色为 anon，会随网页分发。严禁填入管理密钥 |
| AI_ENABLED | 初始值为 false。仅需在私有入口调用模型时设为 true |
| DEEPSEEK_API_KEY | 可选。私有入口使用自己的 DeepSeek API Key |

## 2. 构建

```sh
npm run build:cloud
```

构建只写本机文件。共享入口在 `cloud/dist/m` 和 `cloud/dist/pc`，私有入口在 `cloud/dist/private/`。仅将需要的入口上传到静态托管。

**首次构建后立即安全备份** `cloud/generated/`、`cloud/.env` 和 `cloud/functions/yj-web/sealed.json`。私有入口使用 `generated/private.key`。共享区和私有区各有自己的密钥，重复构建会沿用本机保存的密钥。丢失密钥不能通过重新生成来恢复旧数据。请勿向静态目录上传后端配置、生成的 SQL 或密钥文件。

## 3. 初始化存储和云函数

以下命令从项目根目录开始，适用于 macOS 的 zsh 或 bash。将地域改为你环境的地域。先核对目标环境，不要在已有同名表、函数或目录的环境中直接执行。

```sh
cd cloud
CLI=../node_modules/.bin/tcb
REGION=ap-singapore
ENV_ID=$(node -p "require('./cloudbaserc.json').envId")
"$CLI" login --flow web
"$CLI" hosting detail -e "$ENV_ID" -r "$REGION"
"$CLI" gateway policy get -e "$ENV_ID" -r "$REGION"
```

首次初始化时执行下列两份 SQL，各执行一次。已有数据的实例升级时跳过。

```sh
"$CLI" pg query -e "$ENV_ID" -r "$REGION" --sql "$(cat generated/shared.sql)"
"$CLI" pg query -e "$ENV_ID" -r "$REGION" --sql "$(cat generated/private.sql)"
```

两个独立的表分别为 `yj_demo_v1` 和 `yj_space_v1`。对应过程校验访问证明，按版本号进行原子写入，匿名角色没有直接读写表的权限。

```sh
"$CLI" fn deploy yj-web --httpFn --runtime Nodejs20.19 --dir ./functions/yj-web --install-dependency false -e "$ENV_ID" -r "$REGION"
```

函数以 `scf_bootstrap` 启动，监听 9000 端口。若上一步检查确认没有自定义网关策略，可使用以下命令。**若已存在自定义策略**，先备份并将 `yj.rego` 中的单条规则合并进已有策略，避免覆盖其他项目。

```sh
"$CLI" gateway policy set -f yj.rego -e "$ENV_ID" -r "$REGION"
```

在控制台确认跨域配置允许 `YJ_ORIGIN` 发起带 Authorization、Content-Type 的 POST 请求。网关负责返回跨域响应头。

## 4. 发布与验收

```sh
"$CLI" hosting deploy ./dist/m m -e "$ENV_ID" -r "$REGION" --verify
"$CLI" hosting deploy ./dist/pc pc -e "$ENV_ID" -r "$REGION" --verify
```

分别打开站点的 `/m/` 和 `/pc/`，用虚构记录验证新增、修改、删除和另一端的自动刷新。共享入口无需登录，持有网址的任何人都可编辑，不能调用付费 AI。

如需独立私有入口，可再将 `dist/private/m` 和 `dist/private/pc` 分别部署到 `private/m`、`private/pc`。用户在私有页面中输入私有口令，切勿把口令放到 URL 或二维码中。启用模型后请使用虚构材料验证，真实请求会消耗额度。限流计数在单个函数实例内维护，无法代替账户预算管理。

## 5. 更新

保留生成的密钥，在项目根目录重新运行 `npm run build:cloud`，然后仅发布发生变化的部分。更换模型配置后需要更新云函数。不要重新执行初始化 SQL。部署前核对目标目录，不要对共享站点根路径执行清理或覆盖操作。

