// MangaDex (mangadex.org) 漫画源插件 for Rulia
// 官方公开 API，无需登录、无需 key。全站最大英文源之一，也含少量其他语种。
//
// ⚠️ 关键前提：MangaDex 会拦截浏览器 UA，明确要求客户端标识自己的身份
//    （返回 "Redirecting to bot challenge page... (if this isn't a browser, don't send a browser UA)"）。
//    所以这里必须用 Rulia/1.0 这类非浏览器 UA，改成 Chrome UA 反而会被挡住。
//
// 接口：
//   GET /manga?limit&offset&title&includedTags[]&originalLanguage[]&contentRating[]&order[<key>]
//   GET /manga/{id}?includes[]=cover_art&includes[]=author
//   GET /manga/{id}/feed?translatedLanguage[]&order[volume]&order[chapter]&limit&offset
//   GET /at-home/server/{chapterId}    → baseUrl + chapter.hash + chapter.data[]
//   GET /manga/tag                     → 77 个标签

const API = 'https://api.mangadex.org'
const UPLOADS = 'https://uploads.mangadex.org'
const UA = 'Rulia/1.0'

// 章节列表/图片要用同一语种，否则编号会重复错乱。
// 这是默认语种；用户在筛选器里选了语言后，详情页会跟着用那个语种（见 rememberLang）。
const LANG = 'en'

// 把列表页选的语种带到详情页（Rulia 的 getMangaData 拿不到筛选参数，只能这样传）
let lastLang = LANG
function rememberLang (filter) {
  if (filter && filter.lang) lastLang = String(filter.lang)
}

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

async function api (path) {
  const raw = await window.Rulia.httpRequest({
    url: API + path,
    method: 'GET',
    headers: { 'User-Agent': UA, 'Accept': 'application/json' }
  })
  let json
  try {
    json = JSON.parse(raw)
  } catch (e) {
    throw new Error('MangaDex 返回非 JSON，可能被网络中间层改写')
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
  return UPLOADS + '/covers/' + manga.id + '/' + f + '.512.jpg'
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
    rememberLang(filter)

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

    // 章节：按列表页选定的语种拉取，分页抓全（feed 单页上限 500）
    const lang = lastLang || LANG
    let chapterList = []
    let offset = 0
    for (let guard = 0; guard < 20; guard++) {
      const cj = await api('/manga/' + encodeURIComponent(id) +
        '/feed?limit=500&offset=' + offset +
        '&translatedLanguage[]=' + encodeURIComponent(lang) +
        '&order[volume]=asc&order[chapter]=asc' +
        '&includeFutureUpdates=0' +
        '&includes[]=scanlation_group')
      const rows = cj.data || []
      for (let i = 0; i < rows.length; i++) {
        const c = rows[i]
        const ca = c.attributes || {}
        const group = ((c.relationships || []).find(function (r) { return r.type === 'scanlation_group' }) || {})
        const gname = group.attributes && group.attributes.name ? group.attributes.name : ''
        let name = ''
        if (ca.volume) name += '卷' + ca.volume + ' '
        name += ca.chapter ? '第' + ca.chapter + '话' : (ca.title || '无编号')
        if (ca.title && ca.chapter) name += ' ' + ca.title
        if (gname) name += ' [' + gname + ']'
        if (ca.pages) name += ' (' + ca.pages + 'P)'
        chapterList.push({ title: name.trim(), url: c.id })
      }
      if (rows.length < 500) break
      offset += 500
    }

    if (!chapterList.length) chapterList = [{ title: '（该语种暂无章节）', url: 'none' }]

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
