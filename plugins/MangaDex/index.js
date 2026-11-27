// MangaDex (mangadex.org) 漫画源插件 for Rulia
// 官方公开 API，无需登录、无需 key。全站最大英文源之一，也含少量其他语种。
//
// ⚠️ 三条实测结论（改动前务必先读，2026-11-27 逐条验过）：
//
// 1) API 的 UA：MangaDex 拦截浏览器 UA，要求客户端表明身份
//    （Chrome UA 会 302 到 /edge/challenge）。用 Rulia/1.0 这类标识才正常。
//
// 2) 图片的 UA —— 两个端点规则不一样，别搞混：
//    · 章节图 cmdxd*.mangadex.network：**不需要**任何 UA，裸请求也能下（实测 2.2MB 成功）
//    · 封面   mangadex.org/covers   ：**需要** UA，否则 400
//      "You must set an appropriate User-Agent header"
//    Rulia 下载图片时不带插件里 httpRequest 的 header，但**插件配置里可以单独设**
//    （插件列表 → 该插件 → 插件配置 → Http 标头 → 添加 User-Agent: Rulia/1.0）。
//    这个标头是按插件存的，不影响其他源。章节图本来就正常。
//
// 3) 限流：api.mangadex.org 对频率极敏感，连续几十个请求就收到
//    "403: Temporarily Banned"，而且是**整站封 IP** —— 列表/详情/封面全部失效，
//    封面还会变 400/403。这时候特别容易误判成「插件坏了」或「强制 UA」。
//    **测图片前先确认 API 本身是通的**，不然会把封禁现象当成 UA 问题。

// 接口：
//   GET /manga?limit&offset&title&includedTags[]&originalLanguage[]&contentRating[]&order[<key>]
//   GET /manga/{id}?includes[]=cover_art&includes[]=author
//   GET /manga/{id}/feed?translatedLanguage[]&order[volume]&order[chapter]&limit&offset
//   GET /at-home/server/{chapterId}    → baseUrl + chapter.hash + chapter.data[]
//   GET /manga/tag                     → 77 个标签

const API = 'https://api.mangadex.org'
// 封面域名。mangadex.org/covers 与 uploads.mangadex.org 都要求 UA，主域少一层跳转
const COVER_HOST = 'https://mangadex.org'
const UA = 'Rulia/1.0'

// 列表筛选用的默认语种（只影响「这个作品有没有该语种的翻译」这个筛选条件，
// 不影响详情页的章节列表 —— 章节是跨语种抓全后再去重的）
const LANG = 'en'

const RATINGS = ['safe', 'suggestive', 'erotica', 'pornographic']

// tag id → 中文名。全部取自 /manga/tag 的真实返回，不是猜的。
const TAGS = [
  ['391b0423-d847-456f-aff0-8b0cfc03066b', 'Action', '动作'],
  ['87cc87cd-a395-47af-b27a-93258283bbc6', 'Adventure', '冒险'],
  ['4d32cc48-9f00-4cca-9b5a-a839f0764984', 'Comedy', '喜剧'],
  ['b9af3a63-f058-46de-a9a0-e0c13906197a', 'Drama', '剧情'],
  ['cdc58593-87dd-415e-bbc0-2ec27bf404cc', 'Fantasy', '奇幻'],
  ['cdad7e68-1419-41dd-bdce-27753074a640', 'Horror', '恐怖'],
  ['423e2eae-a7a2-4a8b-ac03-a8351462d71d', 'Romance', '恋爱'],
  ['256c8bd9-4904-4360-bf4f-508a76d67183', 'Sci-Fi', '科幻'],
  ['ee968100-4191-4968-93d3-f82d72be7e46', 'Mystery', '悬疑'],
  ['e5301a23-ebd9-49dd-a0cb-2add944c7fe9', 'Slice of Life', '日常'],
  ['caaa44eb-cd40-4177-b930-79d3ef2afe87', 'School Life', '校园'],
  ['69964a64-2f90-4d33-beeb-f3ed2875eb4c', 'Sports', '体育'],
  ['799c202e-7daa-44eb-9cf7-8a3c0441531e', 'Martial Arts', '武侠'],
  ['aafb99c1-7f60-43fa-b75f-fc9502ce29c7', 'Harem', '后宫'],
  ['33771934-028e-4cb3-8744-691e866a923e', 'Historical', '历史'],
  ['f42fbf9e-188a-447b-9fdc-f19dc1e4d685', 'Music', '音乐'],
  ['3b60b75c-a2d7-4860-ab56-05f391bb889c', 'Psychological', '心理'],
  ['eabc5b4c-6aff-42f3-b657-3e90cbd00b75', 'Supernatural', '超自然'],
  ['50880a9d-5440-4732-9afb-8f457127e836', 'Mecha', '机甲'],
  ['a3c67850-4684-404e-9b7f-c69850ee5da6', "Girls' Love", '百合'],
  ['5920b825-4181-4a17-beeb-9918b0ff7a30', "Boys' Love", '耽美'],
  ['07251805-a27e-4d59-b488-f0bfbec15168', 'Thriller', '惊悚'],
  ['ace04997-f6bd-436e-b261-779182193d3d', 'Isekai', '异世界'],
  ['0bc90acb-ccc1-44ca-a34a-b9f3a73259d0', 'Reincarnation', '转生'],
  ['292e862b-2d17-4062-90a2-0356caa4ae27', 'Time Travel', '时空穿越'],
  ['f8f62932-27da-4fe4-8ee1-6779a8c5edba', 'Tragedy', '悲剧'],
  ['c8cbe35b-1b2b-4a3f-9c37-db84c4514856', 'Medical', '医疗'],
  ['ac72833b-c4e9-4878-b9db-6c8a4a99444a', 'Military', '军事'],
  ['df33b754-73a3-4c54-80e6-1a74a8058539', 'Police', '警察'],
  ['ea2bc92d-1c26-4930-9b7c-d5c0dc1b6869', 'Cooking', '美食'],
  ['fad12b5e-68ba-460e-b933-9ae8318f5b65', 'Gyaru', '辣妹'],
  ['da2d50ca-3018-4cc0-ac7a-6b7d472a29ea', 'Delinquents', '不良']
]

const TAG_CN = {}
TAGS.forEach(function (t) { TAG_CN[t[0]] = t[2] })

function fail (e) {
  window.Rulia.endWithException(e && e.message ? e.message : String(e))
}

// 语种优先级：中文 > 英语 > 其他。数字越小越优先。
function langRank (lang) {
  const l = String(lang || '').toLowerCase()
  if (l === 'zh' || l === 'zh-hk' || l === 'zh-hans' || l === 'zh-hant') return 0
  if (l === 'en') return 1
  return 2
}

// 语种代码转成能看懂的名字（章节标题里用）
const LANG_NAME = {
  en: '英', zh: '中', 'zh-hk': '繁中', 'zh-hans': '简中', 'zh-hant': '繁中',
  ja: '日', ko: '韩', fr: '法', de: '德', es: '西', 'es-la': '西', pt: '葡',
  'pt-br': '葡', ru: '俄', it: '意', id: '印尼', th: '泰', vi: '越',
  ar: '阿', tr: '土', pl: '波', nl: '荷', cs: '捷克', la: '拉丁', uk: '乌'
}
function langLabel (lang) {
  if (!lang) return ''
  return LANG_NAME[String(lang).toLowerCase()] || String(lang)
}

// 把一个作品的章节全部拉下来（不限语种）。
// feed 单页上限 500，靠 offset 翻页；用 seen 按 id 去重防接口重复返回。
async function fetchAllChapters (mangaId) {
  const seen = {}
  const rows = []
  let offset = 0
  // 上限 20 页 = 1 万条，正常作品远达不到；纯粹防死循环
  for (let guard = 0; guard < 20; guard++) {
    const cj = await api('/manga/' + encodeURIComponent(mangaId) +
      '/feed?limit=500&offset=' + offset +
      '&order[volume]=asc&order[chapter]=asc' +
      '&includeFutureUpdates=0')
    const batch = cj.data || []
    if (!batch.length) break
    for (let i = 0; i < batch.length; i++) {
      const c = batch[i]
      if (seen[c.id]) continue
      seen[c.id] = 1
      rows.push(c)
    }
    offset += 500
    // 已经翻到底（total 给的是总条数）
    if (typeof cj.total === 'number' && offset >= cj.total) break
    if (batch.length < 500) break
  }
  return rows
}

// 按章节号去重。同一号只保留语种优先级最高的那条。
// 没有章节号的（番外/单话）用 id 当 key，避免被误合并。
function dedupeChapters (rows) {
  const byKey = {}
  for (let i = 0; i < rows.length; i++) {
    const c = rows[i]
    const ca = c.attributes || {}
    const num = String(ca.chapter == null ? '' : ca.chapter).trim()
    const vol = String(ca.volume == null ? '' : ca.volume).trim()
    const key = num ? (vol ? vol + '-' + num : num) : '__' + c.id
    const prev = byKey[key]
    if (!prev || langRank(ca.translatedLanguage) < langRank(prev.attributes.translatedLanguage)) {
      byKey[key] = c
    }
  }

  // 排序：能转数字的按数字升序，转不了的排最后
  const list = Object.keys(byKey).map(function (k) { return byKey[k] })
  list.sort(function (x, y) {
    const nx = parseFloat(String((x.attributes || {}).chapter || '').replace(/[^\d.]/g, ''))
    const ny = parseFloat(String((y.attributes || {}).chapter || '').replace(/[^\d.]/g, ''))
    const vx = parseFloat(String((x.attributes || {}).volume || '').replace(/[^\d.]/g, ''))
    const vy = parseFloat(String((y.attributes || {}).volume || '').replace(/[^\d.]/g, ''))
    const a = isNaN(nx) ? Number.MAX_SAFE_INTEGER : nx
    const b = isNaN(ny) ? Number.MAX_SAFE_INTEGER : ny
    if (a !== b) return a - b
    const av = isNaN(vx) ? 0 : vx
    const bv = isNaN(vy) ? 0 : vy
    if (av !== bv) return av - bv
    return 0
  })

  const out = []
  for (let i = 0; i < list.length; i++) {
    const c = list[i]
    const ca = c.attributes || {}
    let name = ''
    if (ca.volume) name += '卷' + ca.volume + ' '
    name += ca.chapter ? '第' + ca.chapter + '话' : (ca.title || '无编号')
    if (ca.title && ca.chapter) name += ' ' + ca.title
    if (ca.pages) name += ' (' + ca.pages + 'P)'
    // 语种标出来，方便判断这章是什么语言
    if (ca.translatedLanguage) name += ' [' + langLabel(ca.translatedLanguage) + ']'
    out.push({ title: name.trim(), url: c.id })
  }
  return out
}

// Rulia 的 httpRequest 在非 2xx 时抛异常，异常信息里带状态码。
// MangaDex 的「临时封禁」返回的是一整个 HTML 页面（"403: Temporarily Banned"），
// 直接抛出去用户只看到 "HTTP 403"，会以为是插件坏了。
function translateError (err) {
  const m = String((err && err.message) || err)
  if (/\b403\b/.test(m)) {
    return new Error('MangaDex 临时封禁了当前网络（403），通常几分钟后自动解除。' +
      '短时间大量刷新/搜索会触发。若持续 403，请换网络后再试。')
  }
  if (/\b429\b/.test(m)) {
    return new Error('MangaDex 请求过于频繁（429），等一两分钟再试。')
  }
  if (/\b404\b/.test(m)) {
    return new Error('MangaDex 找不到该内容（404），可能已下架。')
  }
  if (/\b5\d\d\b/.test(m)) {
    return new Error('MangaDex 服务端异常（' + (m.match(/\b5\d\d\b/) || ['5xx'])[0] + '），稍后再试。')
  }
  return err instanceof Error ? err : new Error(m)
}

async function api (path) {
  let raw
  try {
    raw = await window.Rulia.httpRequest({
      url: API + path,
      method: 'GET',
      headers: { 'User-Agent': UA, 'Accept': 'application/json' }
    })
  } catch (e) {
    throw translateError(e)
  }
  let json
  try {
    json = JSON.parse(raw)
  } catch (e) {
    throw new Error('MangaDex 返回了非 JSON 内容，通常是被临时封禁或网络被劫持。等几分钟重试。')
  }
  if (json && json.result === 'error') {
    const msg = (json.errors && json.errors[0] && json.errors[0].detail) || '未知错误'
    throw new Error('MangaDex：' + msg)
  }
  return json
}

function localTitle (t) {
  if (!t) return ''
  return t.zh || t['zh-hk'] || t['zh-hans'] || t.en || t.ja || t['ja-ro'] ||
    (Object.keys(t).length ? t[Object.keys(t)[0]] : '')
}

function pickText (obj) {
  if (!obj) return ''
  return obj.en || obj.zh || obj.zh_hk || obj.ja ||
    (Object.keys(obj).length ? obj[Object.keys(obj)[0]] : '')
}

function coverOf (manga) {
  const rel = (manga.relationships || []).find(function (r) { return r.type === 'cover_art' })
  const f = rel && rel.attributes && rel.attributes.fileName
  if (!f) return ''
  return COVER_HOST + '/covers/' + manga.id + '/' + f + '.512.jpg'
}

function statusOf (s) {
  if (s === 'completed') return '已完结'
  if (s === 'ongoing') return '连载中'
  if (s === 'hiatus') return '休载'
  if (s === 'cancelled') return '已取消'
  return s || ''
}

async function setMangaListFilterOptions () {
  window.Rulia.endWithResult([
    {
      label: '语言',
      name: 'lang',
      options: [
        { label: '英语', value: 'en' },
        { label: '日语', value: 'ja' },
        { label: '中文（简）', value: 'zh' },
        { label: '中文（繁）', value: 'zh-hk' },
        { label: '韩语', value: 'ko' },
        { label: '西班牙语', value: 'es' }
      ]
    },
    {
      label: '分级',
      name: 'rating',
      options: [
        { label: '全部', value: 'all' },
        { label: '安全', value: 'safe' },
        { label: '安全 + 暗示', value: 'suggestive' },
        { label: '含成人', value: 'adult' }
      ]
    },
    {
      label: '状态',
      name: 'status',
      options: [
        { label: '全部', value: '' },
        { label: '连载中', value: 'ongoing' },
        { label: '已完结', value: 'completed' },
        { label: '休载', value: 'hiatus' }
      ]
    },
    {
      label: '排序',
      name: 'order',
      options: [
        { label: '最新更新', value: 'latestUploadedChapter' },
        { label: '最新上架', value: 'createdAt' },
        { label: '人气', value: 'followedCount' },
        { label: '评分', value: 'rating' },
        { label: '标题', value: 'title' }
      ]
    },
    {
      label: '内容分级',
      name: 'content',
      options: [
        { label: '全部', value: 'all' },
        { label: '仅正常', value: 'normal' },
        { label: '仅成人', value: 'onlyAdult' }
      ]
    },
    {
      label: '题材',
      name: 'genre',
      options: [{ label: '全部', value: '0' }].concat(
        TAGS.map(function (t) { return { label: t[2], value: t[0] } })
      )
    }
  ])
}

function buildQuery (filter) {
  const parts = ['limit=__LIMIT__', 'offset=__OFFSET__']
  parts.push('includes[]=cover_art')

  const lang = filter.lang || LANG
  parts.push('availableTranslatedLanguage[]=' + encodeURIComponent(lang))

  const content = filter.content || 'all'
  if (content === 'normal') {
    parts.push('contentRating[]=safe', 'contentRating[]=suggestive')
  } else if (content === 'onlyAdult') {
    parts.push('contentRating[]=pornographic', 'contentRating[]=erotica')
  } else {
    RATINGS.forEach(function (r) { parts.push('contentRating[]=' + r) })
  }

  if (filter.status) parts.push('status=' + encodeURIComponent(filter.status))

  const order = filter.order || 'latestUploadedChapter'
  parts.push('order[' + encodeURIComponent(order) + ']=desc')

  if (filter.genre && filter.genre !== '0') {
    parts.push('includedTags[]=' + encodeURIComponent(filter.genre))
  }
  return parts
}

async function getMangaList (page, pageSize, keyword, rawFilterOptions) {
  const pageNum = parseInt(page) || 1
  const size = Math.min(parseInt(pageSize) || 20, 100)
  try {
    let filter = {}
    try { filter = rawFilterOptions ? JSON.parse(rawFilterOptions) : {} } catch (e) { filter = {} }

    const parts = buildQuery(filter)
    if (keyword) parts.push('title=' + encodeURIComponent(keyword))

    const qs = parts.join('&')
      .replace('__LIMIT__', size)
      .replace('__OFFSET__', (pageNum - 1) * size)

    const json = await api('/manga?' + qs)
    const list = (json.data || []).map(function (m) {
      return {
        title: localTitle(m.attributes.title) || '(无题)',
        url: m.id,
        coverUrl: coverOf(m)
      }
    })
    window.Rulia.endWithResult({ list: list })
  } catch (error) {
    fail(error)
  }
}

async function getMangaData (dataPageUrl) {
  const id = String(dataPageUrl == null ? '' : dataPageUrl).trim()
  if (!id) { window.Rulia.endWithException('缺少漫画 ID'); return }
  try {
    const json = await api('/manga/' + encodeURIComponent(id) +
      '?includes[]=cover_art&includes[]=author&includes[]=artist')
    const m = json.data
    if (!m) throw new Error('漫画不存在或已下架')
    const a = m.attributes || {}

    const authors = []
    const artists = []
    ;(m.relationships || []).forEach(function (r) {
      if (r.type === 'author' && r.attributes && r.attributes.name) authors.push(r.attributes.name)
      if (r.type === 'artist' && r.attributes && r.attributes.name) {
        if (authors.indexOf(r.attributes.name) === -1) artists.push(r.attributes.name)
      }
    })

    const tags = (a.tags || []).map(function (t) {
      return TAG_CN[t.id] || (t.attributes && t.attributes.name && t.attributes.name.en) || ''
    }).filter(Boolean)

    const meta = []
    if (authors.length) meta.push('作者：' + authors.join(' / '))
    if (artists.length) meta.push('作画：' + artists.join(' / '))
    meta.push('状态：' + statusOf(a.status))
    if (a.year) meta.push('年份：' + a.year)
    if (a.originalLanguage) meta.push('原语种：' + a.originalLanguage)
    if (tags.length) meta.push('标签：' + tags.join('、'))
    if (a.publicationDemographic) meta.push('受众：' + a.publicationDemographic)
    if (a.contentRating) meta.push('分级：' + a.contentRating)
    if (a.lastChapter) meta.push('最新：' + a.lastChapter)

    const descParts = [meta.join('\n')]
    const desc = pickText(a.description)
    if (desc) descParts.push('\n' + desc)

    // ===== 章节：跨语种抓全 → 按章节号去重 =====
    //
    // 为什么不能只取一个语种：实测「葬送的芙莉莲」英语 0 章、全语种 34 条；
    // 「影之实力者」英语 100 章、全语种 854 条。只取英语会少一大半。
    //
    // 为什么不直接全丢给用户：同一章节常有多组翻译/多语种重复，混排会让章节号
    // 乱跳（电锯人全语种 2980 条，去重后只有 100 多章）。所以按 chapter 号去重，
    // 同一号只留一条，语种按「中文 > 英语 > 其他」优先。
    const rows = await fetchAllChapters(id)
    const chapterList = dedupeChapters(rows)

    if (!chapterList.length) chapterList.push({ title: '（该作品暂无可用章节）', url: 'none' })

    window.Rulia.endWithResult({
      title: localTitle(a.title) || '(无题)',
      description: descParts.join('\n'),
      coverUrl: coverOf(m),
      chapterList: chapterList
    })
  } catch (error) {
    fail(error)
  }
}

async function getChapterImageList (chapterUrl) {
  const id = String(chapterUrl == null ? '' : chapterUrl).trim()
  if (!id || id === 'none') {
    window.Rulia.endWithException('该章节目录为空，或该语种下没有章节')
    return
  }
  try {
    const json = await api('/at-home/server/' + encodeURIComponent(id))
    const base = json.baseUrl
    const hash = json.chapter && json.chapter.hash
    const files = (json.chapter && json.chapter.data) || []
    if (!base || !hash || !files.length) {
      throw new Error('该章节没有可读图片（可能已被删除或受版权限制）')
    }
    const result = files.map(function (f) {
      return {
        url: base + '/data/' + hash + '/' + f,
        width: 0,
        height: 0
      }
    })
    window.Rulia.endWithResult(result)
  } catch (error) {
    fail(error)
  }
}

async function getImageUrl (url) {
  window.Rulia.endWithResult(url)
}
