# 大屏「直播画面」用的演示片段

> **这些不是实时流。** 是 `res/raw-v*.mp4`（4:3 / 400×300 / 无音轨）的副本，给 `twin.html` 的「直播画面」用。

| 文件 | 来源 | 画面 | 绑定到哪些点位 |
|---|---|---|---|
| `live-v1.mp4` | `res/raw-v1.mp4` | 走廊机位 | CAM-04 值班室、CAM-05 楼道 1F、CAM-06 楼道 2F 西、CAM-14 消防控制室 |
| `live-v3.mp4` | `res/raw-v3.mp4` | 室内公共区（遮挡场景） | CAM-03 接待大厅、CAM-08 楼梯口、CAM-09/10 食堂、CAM-11 活动室、CAM-12 休息区、CAM-13 厨房 |
| `live-v4.mp4` | `res/raw-v4.mp4` | 逆光走廊 | CAM-01/02 主出入口、CAM-07 楼道 2F 东、CAM-15 后院、CAM-16 备用 |

> **点位 ↔ 片源是写死在 `twin.html` 的 `CAMS[].clip` 上的**，不是按区域猜的。
> 手机端 `app-demo.html` 的 3 路用同一份映射：`CAM-06 → v1`、`CAM-11 → v3`、`CAM-07 → v4`；
> `tools/check_twin.py` 会校验两页的名称与片源是否一致。

## 为什么复制而不是直接引用 `res/`

`res/` 是**原始素材区**，按目录约定不参与发布；`demo/` 是面向客户的产物。
大屏要能单独拷走（`twin.html` + `vendor/` + `media/`），所以在这里放一份发布用副本。

## 为什么不用 base64 内嵌

主页面 `app-demo.html` 是单文件，才把视频内嵌；大屏本来就是「一个页面 + 一个 vendor 目录」，
再内嵌三段视频会让 HTML 涨到 1 MB 以上，反而不好维护。独立 mp4 还能被 `publish/sw.js` 单独预缓存。

## 重新生成

```bash
python tools/reframe_demo_videos.py     # 由 res/ 原片生成 4:3 / 400×300 的 raw-v*.mp4
# 再把 res/raw-v*.mp4 复制成 demo/media/live-v*.mp4
```

> 片段里已烧入「仅供演示」类标识；页面上另有 OSD 的「演示片段 · 非实时流」。
