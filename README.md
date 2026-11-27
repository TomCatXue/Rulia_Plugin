<h1 align="center">Rulia_Plugin</h1>

<p align="center">
  <b>Rulia 漫画源插件合集 · 拷贝漫画 / 禁漫天堂 / NoyAcg / 腾讯动漫 / 再漫画</b>
</p>

<p align="center">
  <a href="https://github.com/TomCatXue/Rulia_Plugin/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/TomCatXue/Rulia_Plugin?style=flat-square&color=4285dd" /></a>
  <a href="https://github.com/TomCatXue/Rulia_Plugin/issues"><img alt="issues" src="https://img.shields.io/github/issues/TomCatXue/Rulia_Plugin?style=flat-square&color=4285dd" /></a>
  <a href="./LICENSE"><img alt="license" src="https://img.shields.io/github/license/TomCatXue/Rulia_Plugin?style=flat-square&color=4285dd" /></a>
</p>

面向 Windows 漫画阅读器 [Rulia](https://apps.microsoft.com/store/detail/9MVVLRZWRXX8) 的漫画源插件，
从 Tachiyomi 扩展移植而来。把下载好的 `.zip` 直接导入 Rulia 即可在线读漫画。

遇到问题、想加新站点，欢迎提 [Issues](https://github.com/TomCatXue/Rulia_Plugin/issues/new)。

## 插件列表

| 图标 | 名称 | 源站 | 功能说明 | 安装 |
| :-: | :--- | :--- | :--- | :---: |
| <img src="plugins/CopyManga/icon.png" height="20" /> | **拷贝漫画** | mangacopy.com | 浏览 / 搜索 / 收藏（可选填 authorization） | <nobr><a href="./dist/CopyManga.v0.2.0.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/JinmanTiantang/icon.png" height="20" /> | **禁漫天堂** | 18comic | 浏览 / 搜索 / 分类；章节图为 WebP（需装 WebP 解码扩展） | <nobr><a href="./dist/JinmanTiantang.v0.1.1.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/NoyAcg/icon.png" height="20" /> | **NoyAcg** | noymanga.com | 需账号密码登录；图片域名强制 `User-Agent: NoyAcg/3.0` | <nobr><a href="./dist/NoyAcg.v0.1.4.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/TencentComics/icon.png" height="20" /> | **腾讯动漫** | ac.qq.com | 浏览 / 搜索 / 详情 / 章节（含付费章节解密） | <nobr><a href="./dist/TencentComics.v0.1.7.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/Zaimanhua/icon.png" height="20" /> | **再漫画** | zaimanhua.com | 浏览 / 搜索 / 筛选（进度·读者群·分类·22 题材） | <nobr><a href="./dist/Zaimanhua.v0.1.0.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/MangaDex/icon.png" height="20" /> | **MangaDex** | mangadex.org | 浏览 / 搜索 / 多语种 / 32 题材；**封面需加自定义请求头** | <nobr><a href="./dist/MangaDex.v0.1.0.zip"><strong>下载</strong></a></nobr> |

## 安装方法

1. 到上面表格「下载」或仓库 `dist/` 目录，下载对应插件的 `.zip`。
2. 打开 Rulia → **插件** → 右上角 **导入**（或 `+`），选择该 zip。
3. 导入后点开插件即可浏览漫画。

> **升级/重装注意：** Rulia 用 zip 文件的 SHA1 识别插件，所以同一插件重新打包后会被当成“另一个插件”并存。
> 升级前先删除旧条目再导入新包，避免列表里出现多个重复插件。

### 各插件额外配置

- **拷贝漫画**：看「书架/收藏」需要在插件设置里填 `authorization`（浏览器抓请求头 `Token xxx`）；只看浏览/搜索可不填。
- **NoyAcg**：必须在插件设置里填 **用户名 + 密码**（账号密码登录 `https://noymanga.com/api/login`）；另外图片域名强制要求请求头 `User-Agent: NoyAcg/3.0`，请在 Rulia 的自定义请求头设置里添加该头，否则封面和章节图不显示。
- **禁漫天堂**：章节图是 WebP，封面/详情正常；如果图片打不开，见下方「解码扩展」。
- **再漫画**：开箱即用，无需登录或填任何配置。章节图是标准 JPEG，不用装解码扩展。
- **MangaDex**：在 Rulia 的**自定义请求头**里加 `User-Agent: Rulia/1.0`，否则**封面不显示**（章节图不受影响）。详见该插件自己的 README。注意它限流很严，短时间大量刷新会收到 403 临时封禁，等几分钟自动恢复。

## 环境前置

部分源的图片是 **WebP / AVIF**，Windows 原生解码不了会报 `无法找到组件 (0x88982F50)`。去微软商店装这三个免费扩展：

- [WebP 图像扩展](https://apps.microsoft.com/detail/9PG2DK419DRG)
- [HEIF 图像扩展](https://apps.microsoft.com/detail/9PMMSR1CGPWG)
- [AV1 视频扩展](https://apps.microsoft.com/detail/9MVZQVXJBQ9V)

装完最好重启一次 Windows 再测。

## 开发文档

写插件踩过的坑都整理到单独文档了，主页面保持干净：

- **[插件开发避坑](./docs/插件开发避坑.md)** —— 代码约束、接口选型、UA/Referer、验证方法

## 插件结构

每个插件目录含四个文件，直接打包成 zip 即可：

```text
TencentComics/
├── index.js       # 插件逻辑（必须）
├── package.json   # 元信息：name / title / version / userConfig（必须）
├── icon.png       # 400×240 图标（必须）
└── README.md      # 插件说明（可选）
```

> 打包时这四个文件必须**位于 zip 根目录**，不能套一层文件夹，否则 Rulia 找不到 `package.json`。

`index.js` 只声明固定全局函数，不导出模块，通过 `window.Rulia.*` 与宿主通信：

```text
setMangaListFilterOptions()        返回筛选器配置
getMangaList(page, pageSize, keyword, rawFilterOptions)  返回 { list: [{title,url,coverUrl}] }
getMangaData(url)                  返回 { title, description, coverUrl, chapterList }
getChapterImageList(chapterUrl)    返回 [{ url, width, height }]
getImageUrl(url)                   下载前改写图片地址

window.Rulia.httpRequest({ url, method, payload, contentType, headers, responseWithHeaders })
window.Rulia.endWithResult(data) / endWithException(msg) / getUserConfig()
```

### 插件配置面板（Rulia 内置）

用户点「插件配置」能打开两个标签页，**都是按插件单独存的**，互不影响：

- **Http 标头** — 给这个插件的所有 HTTP 请求（含图片下载）加自定义头。
  图片 CDN 挑 UA 的源靠这个解决，比如 NoyAcg 填 `User-Agent: NoyAcg/3.0`、MangaDex 填 `Rulia/1.0`。
- **WebView 登录** — 需要交互式登录的源用，比在插件里手写账号密码更稳。

> 注意：`package.json` 里的 `userConfig` 是另一套东西（插件代码通过 `getUserConfig()` 读的文本配置），
> 和这里的 Http 标头面板无关。

## 已评估但暂不收录的源

评估过的站点和放弃原因，省得后来重复踩坑（均为 2026-11-27 实测）：

| 站点 | 结论 | 依据 |
| :--- | :--- | :--- |
| 动漫屋 dm5.cn | ❌ Rulia 无法实现 | 图床要求 `Referer` 精确到章节页 + `cid/key` 签名，两样缺一即 404；`getImageUrl` 改不了请求头 |
| 漫画柜 manhuagui.com | ❌ 不可达 | 四个镜像（`www.`/`tw.`/`mhgui.com`/`tw.mhgui.com`）全部 ECONNRESET |
| Komiic komiic.cc | ⏸ 需登录 | GraphQL 全通，但 `/api/image/{kid}` 未登录返回 402 |
| 漫画人 manhuaren.com | ⏸ 接口变更 | 签名算法（salt+MD5+RSA 匿名注册）已复现，搜索可用，`getDetail` 恒报参数错误 |
| 嬉皮漫画 m.hipmh.com | ❌ Cloudflare | 403 `Just a moment` |
| MangaFire mangafire.to | ❌ Cloudflare | 403 `Just a moment` |
| 18mh | ❌ Cloudflare | 403 `Just a moment` |
| 如漫画 m.rumanhua2.com | ❌ TLS 失败 | 证书不匹配 |
| MangaGeko | ❌ TLS 失败 | 证书不匹配 |
| 漫画神 mangshen.com | ❌ 域名失效 | ECONNRESET，`www.` 证书无效 |

## License

[MIT](./LICENSE)

## 免责声明

本项目仅供**个人学习研究与自用**，请勿用于商业用途或违反源站服务条款的行为。
插件不收集、不上传任何个人数据；使用产生的账号异常、访问受限等后果由使用者自行承担。
部分逻辑改编自 keiyoushi / Tachiyomi 社区开源项目，版权归原作者所有；如认为内容侵权，请提 Issue 联系删除。

