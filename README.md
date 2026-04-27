# Chrome 自动抓取并上传示例

这个项目包含：

1. `chrome-scraper-extension/`：Chrome 扩展，支持
   - 每分钟抓取
   - 每天固定时间抓取
   - 抓指定网页的某个 CSS 元素
   - 上传到你配置的 API
2. `server/`：一个最小服务端示例，可在另一台电脑打开页面查看最新数据。

## 1) 安装扩展

1. 打开 Chrome -> `chrome://extensions/`
2. 打开「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择 `chrome-scraper-extension` 文件夹

## 2) 配置扩展

点击扩展图标 -> 打开设置页面，填写：

- `targetUrl`：要抓取的网页
- `cssSelector`：要抓取的元素（如 `.price`, `#headline`, `h1`）
- `scheduleMode`：`everyMinute` 或 `dailyAt`
- `dailyHour` / `dailyMinute`：每天执行时间
- `uploadUrl`：例如 `https://你的域名/api/ingest`
- `uploadToken`：可选，对应服务端 `INGEST_TOKEN`

## 3) 启动接收服务（示例）

```bash
cd server
npm install
INGEST_TOKEN=your-secret npm start
```

默认监听 `http://localhost:3000`。

- 接收接口：`POST /api/ingest`
- 查看数据：`GET /api/latest`
- 页面查看：`GET /`

## 4) 在另一台电脑查看数据

把 `server` 部署到公网可访问机器（或内网穿透），然后在另一台电脑打开：

- `https://你的域名/`（可视化页面）
- 或 `https://你的域名/api/latest`（JSON）

> 注意：生产环境请加 HTTPS、鉴权和数据库持久化（示例里只保留内存最新一条）。
