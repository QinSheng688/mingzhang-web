# 明账 · Web 版（PWA）

手机浏览器里跑，**加到主屏就是 App**：全屏、有图标、离线可用、数据存本机。
没有 Mac、没有开发者账号、没有 7 天签名限制。

```
MingZhangWeb/
├─ index.html            界面 + 设计系统（墨玉 + 纸白，与 iOS 版同一套 token）
├─ app.js                状态 / 渲染 / 键盘 / CSV / 剪贴板识别
├─ parser.js             付款页解析（与 Swift 版同一套正则与打分）
├─ test-parser.js        Node 下跑 7 个真实样本
├─ sw.js                 Service Worker：代码网络优先，静态资源缓存优先
├─ manifest.webmanifest
├─ icon-180/192/512.png
└─ qr.png                扫码直达
```

## 本地跑

```bash
cd MingZhangWeb
python3 -m http.server 8123
# 电脑上打开 http://127.0.0.1:8123
# 手机上同 Wi-Fi 打开 http://<电脑局域网IP>:8123
```

> 局域网 http 下 Service Worker 不会注册（非安全上下文），所以只能在线用。
> 要离线 + 可安装，必须 https：用 `cloudflared tunnel --url http://localhost:8123`
> 或把本目录丢到 GitHub Pages / 任意静态托管。

## 装到 iPhone

1. Safari 打开链接（必须是 Safari，微信内置浏览器不行）
2. 底部「分享」→ **添加到主屏幕**
3. 主屏出现「明账」，点开是全屏无地址栏

## 识别怎么接

网页读不到别的 App 的屏幕（系统限制），取屏交给快捷指令：

**A. 一步到位（快）**
快捷指令：截取屏幕 → 从图像中提取文本 → 打开 URL
`https://<域名>/?ocr=` 后面接上一步的文本变量。
放进控制中心后，付款页下拉 → 点一下 → 直接弹出确认卡。

**B. 都留在 App 里（稳）**
快捷指令：截取屏幕 → 提取文本 → 拷贝到剪贴板。
回明账点「识别屏幕」→「读取剪贴板」。

## 和原生版的差别

| | Web 版 | 原生版 |
|---|---|---|
| 安装 | 加到主屏，随时 | 需要签名/TestFlight |
| 振动反馈 | ✗ iOS 网页没有振动 API | ✓ 九种 |
| 取屏 | 快捷指令截屏 | ReplayKit 实时帧 / Control Widget |
| 数据 | localStorage（同源） | SwiftData |
| 离线 | ✓ 首次加载后可离线 | ✓ |

数据存在浏览器的 localStorage 里，**加到主屏后不会被系统 7 天清理**，但换手机、清缓存会丢，
所以设置页里放了「导出账单」，养成每月导一次的习惯。

## 自测

```bash
node test-parser.js     # 7/7 通过
```
