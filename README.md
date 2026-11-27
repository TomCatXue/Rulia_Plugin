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

## 环境前置

部分源的图片是 **WebP / AVIF**，Windows 原生解码不了会报 `无法找到组件 (0x88982F50)`。去微软商店装这三个免费扩展：

- [WebP 图像扩展](https://apps.microsoft.com/detail/9PG2DK419DRG)
- [HEIF 图像扩展](https://apps.microsoft.com/detail/9PMMSR1CGPWG)
- [AV1 视频扩展](https://apps.microsoft.com/detail/9MVZQVXJBQ9V)

装完最好重启一次 Windows 再测。

## 插件开发避坑（踩过的坑）

写 Rulia 插件时，以下几点会直接导致“装得上但跑不起来 / 图显示不出来”，记录如下：

1. **源码里不能出现字面量 `</script>`** —— Rulia 用 WebView2 把 `index.js` 嵌进 HTML `<script>` 里执行，字面量 `</script>` 会提前闭合标签，整包报 `未知名称 (0x80020006)`。要用正则解析 HTML 时必须写成 `<\/script>`。
2. **封面/图片 URL 必须是绝对 http(s)** —— Rulia 的图片下载器只认 `http://`、`https://`；`//` 协议相对、相对路径、模板占位符 `<%=...%>`、空字符串都会报 `Only 'http' and 'https' schemes are allowed`。统一用 `absUrl` 归一化，正则里要跳过 `<%=...%>` 模板。
3. **图片 CDN 有 UA/风控** —— 部分 CDN 对无浏览器 UA 的请求返回 403（禁漫 `cdn-msp.*` 就是）。Rulia 下载封面/章节图时不带插件自定义 UA/Cookie。办法：换不校验 UA 的域名（禁漫改用 API 服务器域名）；若源强制特定 UA，只能在 Rulia 的自定义请求头设置里手动加。
4. **不要给 `httpRequest` 传 `timeout`** —— 官方插件都不传这个参数，手写插件传了会导致部分源异常，去掉即可。
5. **插件图标必须是 400×240 横版** —— 官方插件全是白底 + 左侧图标 + 右侧名称的横版图，正方形的会被拉伸变形。
6. **NoyAcg 特殊** —— 必须先 `POST /api/login` 拿会话；图片域名 `img.*` 强制 `User-Agent: NoyAcg/3.0`。
7. **Cloudflare 拦截站不可移植** —— 包子漫画（门卫 PoW）、绅士俱乐部、Hanime1.me 都返回 Cloudflare `Just a moment` 403，Rulia 的 `httpRequest` 拿不到响应体，无法绕过，故未收录。
8. **`window.Rulia.httpRequest` 拿到的是字符串** —— 返回对象的接口要自己 `JSON.parse`，且必须包 try/catch（网络中间层可能塞回一段 HTML），否则解析异常会直接炸掉整个函数。
9. **筛选器的 option `value` 必须是字符串** —— 传数字会被 Rulia 序列化成 `null`，导致筛选参数全空。所有 `value` 统一 `String(...)`。
10. **内部 URL 用自造编码，别依赖站点路径** —— 再漫画插件的漫画/章节 URL 编码成 `<id>` 和 `<id>|<chapterId>`，不拼站点拼音路径。好处是解析零歧义，且站点改版换路径时不用重写。
11. **同一站点常有多个版本的接口** —— 再漫画有 `comic1/comic/detail`（只认拼音 `comic_py`）和 `comic2/comic/detail`（认数字 `id`）。搜索接口返回的条目拼音字段经常被截断或为空，此时只有认数字 id 的接口能救。接新站点时先把所有 detail 变体都试一遍再定方案。
12. **⚠️ 最坑的一类：图片端点强制要求 UA** —— MangaDex 的 API 用 `Rulia/1.0` 一切正常，但**封面和章节图端点都强制校验 UA**，不带就返回 400 `You must set an appropriate User-Agent header`。而 Rulia 下载图片时**不带插件的自定义头**，所以这类站的图在 Rulia 里永远出不来。
    **教训：验证一个源必须连图片端点一起测，不能只测 JSON 接口。** 只测 API 会得出「完全可用」的错误结论。
13. **⚠️ 图片强制 Referer 的站做不了** —— 动漫屋 dm5 的图床要求 `Referer` 精确到章节页（`https://www.dm5.cn/m55713/`），站点根 Referer 和无 Referer 都是 404。Rulia 的 `getImageUrl` 只能返回 URL 字符串，改不了下载时的请求头，而「自定义请求头」是全局的、填不了每章不同的路径。**这类源只能放弃**，别浪费时间写。
14. **⚠️ 限流封禁会伪装成「插件坏了」** —— MangaDex 对请求频率极敏感，连续几十个请求就会收到 `403: Temporarily Banned`，而且是**整站封 IP**：列表、详情、封面**全部**不可用，封面还会变成 403/302。看起来就像插件写错了。
    **对策：** ① 验证脚本必须节流（每次请求间隔 1.5 秒以上），绝不并发 ② 错误信息里把 403/429 翻译成人话，别只显示 `HTTP 403` ③ 遇到全站 403 先等几分钟再判断，别急着改代码。
15. **接新源先做可行性四步** —— ① 探域名（多个镜像都试）② 看服务器头和响应体判断有没有 Cloudflare 门卫（`Just a moment` / `cf-browser-verification`）③ 请求一次 JSON 接口确认数据结构 ④ **拿一张真实的章节图，不带任何请求头试能否 200**。
    第 ④ 步是决定性的：它能同时筛掉「强制 UA」「强制 Referer」「强制签名」三类不可移植的站。**只测 API 不测图片，会得出完全错误的结论。**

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

## 已评估但暂不收录的源

评估过的站点和放弃原因，省得后来重复踩坑（均为 2026-11-27 实测）：

| 站点 | 结论 | 依据 |
| :--- | :--- | :--- |
| MangaDex mangadex.org | ❌ Rulia 无法实现 | 封面和章节图端点**强制校验 UA**，不带 UA 返回 400 `You must set an appropriate User-Agent header`；Rulia 下载图片不带插件自定义头。API 完全可用但图出不来 |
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

