// 再漫画 (zaimanhua.com) 漫画源插件 for Rulia
// 站点前台 Nuxt，数据全在 v4api.zaimanhua.com 的 JSON 接口；无需登录，图片 CDN 无防盗链。
// 关键点：
//   - 列表/筛选 走 comic1/filter（comicList + totalNum）
//   - 搜索      走 app/v1/search/index，必须 source=2（漫画池；source=1 是轻小说，没有 comic_py 也查不到详情）
//   - 详情      走 comic2/comic/detail?id=<数字ID>（comic1/comic/detail 只认拼音 comic_py，搜索结果拼不全）
//   - 章节图    走 comic2/chapter/detail?comic_id=&chapter_id= 返回 page_url[]，sign 参数可丢弃
//   - 内部 url 统一编码成 <数字ID> / <数字ID>|<chapter_id>，避免依赖站点拼音路径

const API = 'https://v4api.zaimanhua.com'
const SITE = 'https://manhua.zaimanhua.com'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'

// 站点统计参数，网页每次都带，带上更稳
const COMMON = 'channel=pc&app_name=zmh&version=1.0.0&uid=0'

// 主题 id → 名称（来自 /api/v1/comic1/filter_type，硬编码省一次请求；接口挂了也不影响筛选器）
const THEMES = [
  [0, '全部'], [1, '冒险'], [2, '搞笑'], [3, '格斗'], [4, '科幻'], [5, '爱情'],
  [6, '侦探'], [7, '竞技'], [8, '校园'], [9, '神鬼'], [10, '段子'], [11, '恐怖'],
  [12, '职场'], [13, '治愈'], [14, '美食'], [15, '推理'], [16, '生活'], [17, '亲情'],
  [18, '百合'], [19, '耽美'], [20, '萌系'], [21, '宅系'], [22, '奇幻']
]

async function getJson (url) {
  const raw = await window.Rulia.httpRequest({
    url: url,
    method: 'GET',
    headers: {
      'User-Agent': UA,
      'Accept': 'application/json, text/plain, */*',
      'Referer': SITE + '/',
      'Origin': SITE
    }
  })
  try {
    return JSON.parse(raw)
  } catch (e) {
    throw new Error('再漫画返回了非 JSON 内容，可能被网络中间层拦截')
  }
}

function fail (error) {
  const msg = error && error.message ? error.message : String(error)
  window.Rulia.endWithException(msg)
}

function tsToDate (sec) {
  const n = parseInt(sec)
  if (!n || n <= 0) return ''
  const d = new Date(n * 1000)
  const p = function (v) { return (v < 10 ? '0' : '') + v }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}

// 封面必须绝对 http(s)；站点偶发给 // 或裸路径，统一归一化
function absUrl (u) {
  const s = String(u == null ? '' : u).trim()
  if (!s) return ''
  if (s.indexOf('https://') === 0) return s
  if (s.indexOf('http://') === 0) return s
  if (s.indexOf('//') === 0) return 'https:' + s
  if (s.charAt(0) === '/') return 'https://images.zaimanhua.com' + s
  return 'https://images.zaimanhua.com/' + s
}

function toListItem (item) {
  return {
    title: String(item.name || item.title || '').trim(),
    url: String(item.id),
    coverUrl: absUrl(item.cover)
  }
}

async function setMangaListFilterOptions () {
  window.Rulia.endWithResult([
    {
      label: '排序',
      name: 'sort',
      // 注意：接口的 sortType=1(热门) 会返回 comicList:null，是服务端问题，故只提供更新时间
      options: [{ label: '更新时间', value: '0' }]
    },
    {
      label: '进度',
      name: 'status',
      options: [{ label: '全部', value: '0' }, { label: '连载中', value: '1' }, { label: '已完结', value: '2' }]
    },
    {
      label: '读者群',
      name: 'audience',
      options: [{ label: '全部', value: '0' }, { label: '少年', value: '3262' }, { label: '少女', value: '3263' }, { label: '青年', value: '3264' }]
    },
    {
      label: '分类',
      name: 'cate',
      options: [{ label: '全部', value: '0' }, { label: '故事漫画', value: '1' }, { label: '四格多格', value: '2' }]
    },
    {
      label: '题材',
      name: 'theme',
      options: THEMES.map(function (t) { return { label: t[1], value: String(t[0]) } })
    }
  ])
}

async function getMangaList (page, pageSize, keyword, rawFilterOptions) {
  const pageNum = parseInt(page) || 1
  const size = parseInt(pageSize) || 20
  try {
    if (keyword) {
      const url = API + '/app/v1/search/index?keyword=' + encodeURIComponent(keyword) +
        '&source=2&page=' + pageNum + '&size=' + size
      const json = await getJson(url)
      const list = (json.data && json.data.list) || []
      window.Rulia.endWithResult({ list: list.map(toListItem) })
      return
    }

    let filter = {}
    try { filter = rawFilterOptions ? JSON.parse(rawFilterOptions) : {} } catch (e) { filter = {} }

    const pick = function (key, fallback) {
      const v = filter[key]
      return v === undefined || v === null || v === '' ? fallback : v
    }

    // 用 comic1/filter 而不是 update_list：前者支持完整筛选和 totalNum，字段是 name/cover
    const url = API + '/api/v1/comic1/filter?' + COMMON +
      '&sortType=' + pick('sort', '0') +
      '&page=' + pageNum +
      '&size=' + size +
      '&status=' + pick('status', '0') +
      '&audience=' + pick('audience', '0') +
      '&theme=' + pick('theme', '0') +
      '&cate=' + pick('cate', '0') +
      '&firstLetter='

    const json = await getJson(url)
    if (json.errno !== 0) throw new Error('再漫画列表错误：' + (json.errmsg || json.errno))
    const data = json.data || {}
    const list = data.comicList || []
    window.Rulia.endWithResult({ list: list.map(toListItem) })
  } catch (error) {
    fail(error)
  }
}

async function getMangaData (dataPageUrl) {
  const id = String(dataPageUrl == null ? '' : dataPageUrl).trim()
  if (!/^\d+$/.test(id)) {
    window.Rulia.endWithException('无法识别的漫画地址：' + id)
    return
  }
  try {
    const json = await getJson(API + '/api/v1/comic2/comic/detail?' + COMMON + '&id=' + id)
    if (json.errno !== 0) throw new Error('漫画不存在或已下架（' + (json.errmsg || json.errno) + '）')
    const info = (json.data && json.data.comicInfo) || {}

    // chapterList 是 [{title:'连载', data:[...]}, {title:'第01卷', data:[...]}]
    const groups = info.chapterList || []
    const chapterList = []
    for (let g = 0; g < groups.length; g++) {
      const group = groups[g] || {}
      const groupName = String(group.title || '').trim()
      const items = group.data || []
      // 章节按 chapter_order 升序；个别组接口给的是倒序，这里统一排一次
      const sorted = items.slice().sort(function (a, b) {
        return (parseInt(a.chapter_order) || 0) - (parseInt(b.chapter_order) || 0)
      })
      for (let i = 0; i < sorted.length; i++) {
        const ch = sorted[i] || {}
        let name = String(ch.chapter_title || '').trim() || ('第' + ch.chapter_order + '话')
        if (ch.is_fee) name = '[付费] ' + name
        // 多卷本才加卷名前缀，单组「连载」不加，否则列表里全是冗余前缀
        const title = groups.length > 1 && groupName ? groupName + ' · ' + name : name
        chapterList.push({ title: title, url: id + '|' + ch.chapter_id })
      }
    }

    const authorNames = (info.authorsTagList || []).map(function (a) { return a.tagName }).filter(Boolean)
    const themes = (info.themeTagList || []).map(function (t) { return t.tagName }).filter(Boolean)
    const statusTag = (info.statusTagList || []).map(function (t) { return t.tagName }).filter(Boolean)
    const zone = (info.zoneTagList || []).map(function (t) { return t.tagName }).filter(Boolean)

    const meta = []
    if (authorNames.length) meta.push('作者：' + authorNames.join(' / '))
    if (statusTag.length) meta.push('状态：' + statusTag.join(' '))
    if (zone.length) meta.push('地区：' + zone.join(' '))
    if (themes.length) meta.push('题材：' + themes.join(' / '))
    if (info.lastUpdateTime) meta.push('更新：' + tsToDate(info.lastUpdateTime) + (info.lastUpdateChapterName ? '（' + info.lastUpdateChapterName + '）' : ''))
    if (info.hitNum) meta.push('点击：' + info.hitNum)
    if (info.subNum) meta.push('订阅：' + info.subNum)

    const descParts = []
    if (meta.length) descParts.push(meta.join('\n'))
    if (info.aliasName) descParts.push('别名：' + info.aliasName)
    if (info.description) descParts.push('\n' + String(info.description).trim())
    if (info.comicNotice) descParts.push('\n公告：' + String(info.comicNotice).trim())

    window.Rulia.endWithResult({
      title: String(info.title || '').trim() || ('漫画 ' + id),
      description: descParts.join('\n'),
      coverUrl: absUrl(info.cover),
      chapterList: chapterList
    })
  } catch (error) {
    fail(error)
  }
}

async function getChapterImageList (chapterUrl) {
  const raw = String(chapterUrl == null ? '' : chapterUrl).trim()
  const parts = raw.split('|')
  if (parts.length !== 2 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) {
    window.Rulia.endWithException('无法识别的章节地址：' + raw)
    return
  }
  try {
    const json = await getJson(API + '/api/v1/comic2/chapter/detail?' + COMMON +
      '&comic_id=' + parts[0] + '&chapter_id=' + parts[1])
    if (json.errno !== 0) throw new Error('章节读取失败：' + (json.errmsg || json.errno))
    const info = (json.data && json.data.chapterInfo) || {}
    const pages = info.page_url || []
    if (!pages.length) {
      // 付费/已锁章节会返回空数组，明确提示而不是给空白阅读器
      throw new Error('该章节没有可读图片（可能需要购买或章节已下架）')
    }
    const result = pages.map(function (u) {
      // page_url 里的 sign/t 实测不校验，但保留原样最稳（CDN 将来若收紧也不用改）
      return { url: absUrl(u), width: 0, height: 0 }
    })
    window.Rulia.endWithResult(result)
  } catch (error) {
    fail(error)
  }
}

async function getImageUrl (url) {
  window.Rulia.endWithResult(url)
}
