// 从 GitHub 导入史记八书/世家/列传到数据库
// 用法: cd server && npx tsx scripts/import-shiji.ts

const GITHUB_API = 'https://api.github.com/repos/alephpi/24histories-simplified-chinese/contents'
const RAW_BASE = 'https://raw.githubusercontent.com/alephpi/24histories-simplified-chinese/master'
const DB_API = 'http://localhost:5194/api/texts'

// 史记各部分
const SECTIONS: Array<{ path: string; source: string }> = [
  { path: '史记/八书', source: '史记·八书' },
  { path: '史记/三十世家', source: '史记·世家' },
  { path: '史记/七十列传', source: '史记·列传' },
]

interface FileInfo { name: string; download_url: string }

async function fetchJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: { Accept: 'application/vnd.github.v3+json' },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res.json()
}

// 提取干净标题: "第一章-礼书-原文.html" → "礼书"
function extractTitle(fileName: string): string {
  return fileName
    .replace(/^第.+?章-/, '')  // 去"第一章-"
    .replace(/-原文\.html$/, '')  // 去"-原文.html"
    .trim()
}

// 解析 HTML 提取正文
function parseHtml(html: string): string {
  const matches = html.matchAll(/<p>(.*?)<\/p>/g)
  const paragraphs: string[] = []
  for (const m of matches) {
    let text = m[1]
    // 去除 HTML 标签
    text = text.replace(/<[^>]+>/g, '')
    // 去除内联拼音注释: "黼(fǔ)黻" → "黼黻"
    text = text.replace(/\([a-zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜńň]+\)/gi, '')
    // HTML 实体解码
    text = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    text = text.trim()
    if (text) paragraphs.push(text)
  }
  return paragraphs.join('\n\n')
}

async function main() {
  console.log('=== 史记导入脚本 ===\n')

  // 获取已有典籍列表，避免重复导入
  const existingRes = await fetch(`${DB_API}`)
  const existingTexts: Array<{ id: number; title: string; source: string }> = existingRes.ok ? await existingRes.json() : []
  const existingTitles = new Set(existingTexts.map(t => t.title))

  let totalCreated = 0
  let totalSkipped = 0

  for (const section of SECTIONS) {
    console.log(`\n📂 处理: ${section.path}`)

    let files: FileInfo[]
    try {
      files = await fetchJson(`${GITHUB_API}/${encodeURIComponent(section.path)}`)
    } catch (err) {
      console.error(`  ❌ 获取文件列表失败: ${(err as Error).message}`)
      continue
    }

    // 只取原文文件
    const originFiles = files.filter(f => f.name.endsWith('-原文.html'))

    for (const file of originFiles) {
      const title = extractTitle(file.name)
      if (existingTitles.has(title)) {
        console.log(`  ⏭ 已存在: ${title}`)
        totalSkipped++
        continue
      }

      try {
        // 下载原文
        const fileUrl = `${RAW_BASE}/${encodeURI(section.path.replace(/^史记\//, '史记/'))}/${encodeURIComponent(file.name)}`
        // 实际路径需要用 URL 编码但 / 不能编码
        const urlParts = file.download_url || fileUrl
        const rawRes = await fetch(urlParts)
        if (!rawRes.ok) {
          console.error(`  ❌ 下载失败: ${title} (HTTP ${rawRes.status})`)
          continue
        }
        const html = await rawRes.text()
        const content = parseHtml(html)

        if (content.length < 100) {
          console.error(`  ⚠ 内容太短: ${title} (${content.length} 字)`)
          continue
        }

        // 上传到数据库
        const createRes = await fetch(DB_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, source: section.source, content }),
        })

        if (createRes.ok) {
          const created = await createRes.json()
          console.log(`  ✅ ${title} (${content.length} 字) → id=${created.id}`)
          totalCreated++
        } else {
          const err = await createRes.json().catch(() => ({ error: 'unknown' }))
          console.error(`  ❌ 创建失败: ${title} - ${err.error}`)
        }
      } catch (err) {
        console.error(`  ❌ 处理出错: ${title} - ${(err as Error).message}`)
      }
    }
  }

  console.log(`\n=== 完成: 新增 ${totalCreated} 篇, 跳过 ${totalSkipped} 篇 ===`)
}

main().catch(console.error)
