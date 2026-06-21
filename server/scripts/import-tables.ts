// 导入史记十表
const GITHUB_API = 'https://api.github.com/repos/alephpi/24histories-simplified-chinese/contents'
const DB_API = 'http://localhost:5194/api/texts'

async function fetchJson(url: string) {
  const res = await fetch(url, { headers: { Accept: 'application/vnd.github.v3+json' } })
  return res.json()
}

function extractTitle(name: string) {
  return name.replace(/^第.+?章-/, '').replace(/-原文\.html$/, '').trim()
}

function parseHtml(html: string) {
  const matches = html.matchAll(/<p>(.*?)<\/p>/g)
  const paragraphs: string[] = []
  for (const m of matches) {
    let text = m[1]
    text = text.replace(/<[^>]+>/g, '')
    text = text.replace(/\([a-zāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜńň]+\)/gi, '')
    text = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    text = text.trim()
    if (text) paragraphs.push(text)
  }
  return paragraphs.join('\n\n')
}

async function main() {
  console.log('=== 导入史记十表 ===\n')

  const existingRes = await fetch(DB_API)
  const existingTexts: Array<{ title: string }> = existingRes.ok ? await existingRes.json() : []
  const existingTitles = new Set(existingTexts.map(t => t.title))

  const files = await fetchJson(`${GITHUB_API}/${encodeURIComponent('史记/十表')}`)
  const originFiles = files.filter((f: any) => f.name.endsWith('-原文.html'))

  let created = 0
  for (const file of originFiles) {
    const title = extractTitle(file.name)
    if (existingTitles.has(title)) {
      console.log(`  ⏭ 已存在: ${title}`)
      continue
    }

    const rawRes = await fetch(file.download_url)
    if (!rawRes.ok) { console.error(`  ❌ 下载失败: ${title}`); continue }

    const html = await rawRes.text()
    const content = parseHtml(html)
    if (content.length < 30) { console.error(`  ⚠ 太短: ${title} (${content.length}字)`); continue }

    const createRes = await fetch(DB_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, source: '史记·表', content }),
    })

    if (createRes.ok) {
      const d = await createRes.json() as any
      console.log(`  ✅ ${title} (${content.length}字) → id=${d.id}`)
      created++
    } else {
      const err = await createRes.json().catch(() => ({ error: 'unknown' }))
      console.error(`  ❌ 创建失败: ${title} - ${(err as any).error}`)
    }
  }

  console.log(`\n=== 完成: 新增 ${created} 篇 ===`)
}

main().catch(console.error)
