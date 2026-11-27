<h1 align="center">Rulia_Plugin</h1>

<p align="center">
  <b>Rulia 漫画源插件合集</b>
</p>

<p align="center">
  <a href="https://github.com/TomCatXue/Rulia_Plugin/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/TomCatXue/Rulia_Plugin?style=flat-square&color=4285dd" /></a>
  <a href="https://github.com/TomCatXue/Rulia_Plugin/issues"><img alt="issues" src="https://img.shields.io/github/issues/TomCatXue/Rulia_Plugin?style=flat-square&color=4285dd" /></a>
</p>

面向 Windows 漫画阅读器 [Rulia](https://apps.microsoft.com/store/detail/9MVVLRZWRXX8) 的漫画源插件，
从 Tachiyomi 扩展移植而来。下载 `.zip` 导入 Rulia 即可在线读漫画。

遇到问题、想加新站点，欢迎提 [Issues](https://github.com/TomCatXue/Rulia_Plugin/issues/new)。

## 插件列表

| 图标 | 名称 | 源站 | 功能说明 | 安装 |
| :-: | :--- | :--- | :--- | :---: |
| <img src="plugins/CopyManga/icon.png" height="20" /> | **拷贝漫画** | mangacopy.com | 浏览 / 搜索 / 收藏（可选填 authorization） | <nobr><a href="./dist/CopyManga.v0.2.0.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/JinmanTiantang/icon.png" height="20" /> | **禁漫天堂** | 18comic | 浏览 / 搜索 / 分类；章节图为 WebP（需装 WebP 解码扩展） | <nobr><a href="./dist/JinmanTiantang.v0.1.1.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/NoyAcg/icon.png" height="20" /> | **NoyAcg** | noymanga.com | 需账号密码登录；图片域名强制 `User-Agent: NoyAcg/3.0` | <nobr><a href="./dist/NoyAcg.v0.1.4.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/TencentComics/icon.png" height="20" /> | **腾讯动漫** | ac.qq.com | 浏览 / 搜索 / 详情 / 章节（含付费章节解密） | <nobr><a href="./dist/TencentComics.v0.1.7.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/Zaimanhua/icon.png" height="20" /> | **再漫画** | zaimanhua.com | 浏览 / 搜索 / 筛选（进度·读者群·分类·22 题材） | <nobr><a href="./dist/Zaimanhua.v0.1.0.zip"><strong>下载</strong></a></nobr> |
| <img src="plugins/MangaDex/icon.png" height="20" /> | **MangaDex** | mangadex.org | 浏览 / 搜索 / 多语种 / 32 题材；封面需加 `User-Agent: Rulia/1.0` | <nobr><a href="./dist/MangaDex.v0.1.0.zip"><strong>下载</strong></a></nobr> |

## 安装

1. 下载上表对应的 `.zip`（或到 `dist/` 目录）
2. Rulia → **插件** → 右上角 **导入**，选择 zip
3. 需要配请求头的插件（NoyAcg / MangaDex），到 **插件配置 → Http 标头** 里按表格说明添加

> **升级注意：** Rulia 用 zip 的 SHA1 识别插件，重新打包会被当成“另一个插件”并存。
> 升级前先删掉旧条目。

## 环境前置

部分源的图片是 **WebP / AVIF**，Windows 原生解码不了会报 `无法找到组件 (0x88982F50)`。装这三个免费扩展：

- [WebP 图像扩展](https://apps.microsoft.com/detail/9PG2DK419DRG)
- [HEIF 图像扩展](https://apps.microsoft.com/detail/9PMMSR1CGPWG)
- [AV1 视频扩展](https://apps.microsoft.com/detail/9MVZQVXJBQ9V)

装完重启一次 Windows 再测。

## 开发文档

- **[插件开发避坑](./docs/插件开发避坑.md)** —— 代码约束、接口选型、UA/Referer、验证方法

## 免责声明

详见 **[DISCLAIMER.md](./DISCLAIMER.md)**：仅供个人学习研究自用，不得商业使用；使用风险自负。
