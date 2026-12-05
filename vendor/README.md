# three.js 本地依赖（vendor）

> **这是第三方产物，不要手改。** 由 `tools/build_twin_vendor.mjs` 生成。

| 项 | 值 |
|---|---|
| 版本 | three.js r0.185.1（`0.185.1`） |
| 来源 | [three.js](https://threejs.org) · MIT License |
| 本机源路径 | `C:/WYY/Dev/AI4Fun/mini-demos/car-demo/node_modules/three` |
| 打包方式 | esbuild 0.25.12 `--bundle --minify --format=iife --global-name=THREE` |
| 产物 | `three.min.js`（713.8 KB）+ `three.min.js.sha256` |
| 生成日期 | 2026-12-05 |

## 为什么打进仓库

大屏页 `twin.html` 要满足与手机端演示相同的两条约束：

1. **双击 `file://` 能开** —— `<script type="module">` 在 `file://` 下会被 CORS 拦掉，经典脚本不会；
2. **断网能开** —— 不引 CDN，`publish/sw.js` 把它列进预缓存。

## 怎么重建

```bash
node tools/build_twin_vendor.mjs          # 重建
node tools/build_twin_vendor.mjs --check  # 只校验（CI 用）
```

脚本按 `THREE_DIR` / `ESBUILD` 环境变量找依赖，缺省用本机已安装的 three 与 esbuild，**不联网**。
重建结果按字节确定（banner 不含日期），因此 `--check` 可以直接比 SHA256。

## 注意

- 升级 three 后必须重跑 `node tools/build_twin_vendor.mjs`，并同步 `publish/vendor/`（`python tools/embed_demo_videos.py --sync-publish`）。
- 当前构建是完整导出（便于页面按需取用），体积约 700 KB；只有 `twin.html` 加载，手机端主页面不引入。
