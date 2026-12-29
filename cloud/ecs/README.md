# 阿里云共享版

在工程根目录用 Node 24、Python 3 和 cwebp 运行 `npm run test:ecs`。产物位于 `cloud/dist/ecs`，包括 HTML、WebP、server.cjs 和校验模块。源代码不含线上班级内容。首页直接渲染服务端内存里的当前版本，随后检查更新。如果班级数据大于 64 KiB，会先读本地共享班级缓存或显示空首页，收到数据后才能保存。

## 实例布局

- Nginx 按 yujian.conf 提供 /m、/pc、/assets 和 /sync。Node.js 仅监听本机 8790 端口。
- 运行账户 yujian 无登录权限。Node 24 位于 /opt/yujian/node，构建产物位于 /opt/yujian/app。通过 systemd 的 yujian.service 启动。
- 首次运行需要在 /var/lib/yujian/initial.json 放置带 revision 和 data 的共享班级备份。仅允许公开样例名单。已有数据库会直接读取最新版本，重新部署前端无需再次导入。
- 数据库 /var/lib/yujian/class.sqlite 保留最近 32 个版本。备份时用 SQLite 的在线备份功能或停止服务后备份整个数据目录。不要将数据库、初始数据、证书私钥或部署凭据放入网站目录或 Git。
- Certbot 位于 /opt/yj-cert，验证目录为 /var/www/yj-acme。yj-renew.timer 每天检查四次，到期前续签成功后重载 Nginx。保持 80 和 443 可用。
- 如更换公网地址，须同时变更证书、Nginx、服务的 PUBLIC_ORIGIN、续签任务和二维码。

## 运维检查

```sh
systemctl status yujian nginx yj-renew.timer
systemctl list-timers yj-renew.timer
journalctl -u yujian -u yj-renew.service -n 50
nginx -t
```

腾讯云共享版保留在旧地址，不与此处双写。私有班级与此服务隔离。

## DeepSeek

手机端和电脑端共享服务器上的五个接口。通过 Nginx 暴露 /api/ai/status 及 /api/ai/ 下的 organize、clues、insights、plans、review。AI 按钮先展示匿名材料，确认后发送。建议要经教师采纳后才会随班级数据同步。自动关键词提示仍由本地生成，手动触发的 DeepSeek 分析失败时会提示错误。

本机配置目录 /etc/yujian 权限为 700，ai.env 文件归 root 所有且权限为 600。由 systemd 读取，修改后需重启 yujian 服务。不要把该文件放到发布包、代码仓库或网页目录。服务按以下配置使用站点所有者的余额，任何持有网址的人都可触发，按全站滚动 24 小时统计调用尝试，未区分访客。状态检查不调用模型。

```dotenv
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-flash
AI_ENABLED=true
AI_TIMEOUT_MS=42000
AI_REQUESTS_PER_USER_PER_MINUTE=6
AI_REQUESTS_PER_SPACE_PER_DAY=60
```

如需暂停模型调用，将 AI_ENABLED 设为 false 并重启服务。共享班级仍可手动记录。AI 限额表仅保存调用时间，应用不另存提示内容和未采纳的回复。不要录入学生真实信息。

## 在新服务器上复现

1. 在构建机准备 `cloud/dist/ecs/`，可直接使用包内产物。服务器准备 Node.js 24、Nginx、systemd 和已生效的 HTTPS 证书。网站只需对外提供 80 和 443，应用端口 8790 仅供本机。
2. 创建无登录权限的 yujian 用户和同名组。将 `cloud/dist/ecs/` 中的文件和 assets 目录放到 `/opt/yujian/app/`，使服务用户能读程序和 Nginx 能读图片。使用 `command -v node` 找出实际路径，修改 yujian.service 的 ExecStart。
3. 在工程根目录执行 `node scripts/seed.cjs .local/new-server`。把产生的 initial.json 复制到新服务器的 `/var/lib/yujian/`。数据目录由 yujian 用户拥有，权限为 700。已有数据库时应保留原目录，不要覆盖。初始文件仅在数据库首次初始化时读取。
4. 将根目录 ai.env.example 放到 `/etc/yujian/ai.env`，按上文设置权限和 Key。未配置 Key 也要保留此文件，供 systemd 读取。
5. 示例配置中的 8.148.220.113 指向原站。为新站替换 yujian.conf、yujian.service 和 yj-renew.service 中的地址和证书路径。PUBLIC_ORIGIN 必须与浏览器地址的协议、主机、端口一致，末尾不加斜线。按实际安装路径修改 Certbot。使用其他证书管理方案时沿用自己的续签任务。
6. 安装 yujian.service 到 /etc/systemd/system/，将站点配置放入 Nginx 的 conf.d。确认已持有对应证书，执行下列命令。若采用所附续签方案，再安装同目录中的 yj-renew.timer 与 yj-renew.service，重载 systemd 并启用定时器。

```sh
systemctl daemon-reload
systemctl enable --now yujian
nginx -t && systemctl reload nginx
curl -fsS http://127.0.0.1:8790/api/ai/status
```

检查新站的 /m、/pc、头像和同步。此版本默认无访客口令，公网部署前请确认愿意共享数据和 API 额度。单机运行服务，避免多个进程同时更新同一份 SQLite 数据。
