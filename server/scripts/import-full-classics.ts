// 纯 raw URL 导入，零 API 调用，不受限流
const RAW = 'https://raw.githubusercontent.com/NiuTrans/Classical-Modern/master/古文原文'
const DB = 'http://localhost:5194/api/texts'
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

function ep(s: string) { return s.split('/').map(encodeURIComponent).join('/') }
async function dl(path: string): Promise<string> {
  const r = await fetch(`${RAW}/${ep(path)}`)
  if (!r.ok) return ''
  return r.text()
}

async function buildChapter(book: string, chapter: string): Promise<string> {
  const cns = ['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十']
  const texts: string[] = []
  for (let i = 1; i <= 20; i++) {
    const path = `${book}/${chapter}/第${cns[i-1]}节/text.txt`
    const txt = await dl(path)
    if (txt && txt.trim()) texts.push(txt.trim())
    if (!txt && i > 2 && texts.length > 0) break
  }
  return texts.join('\n\n')
}

const MENGZI = ['梁惠王章句上','梁惠王章句下','公孙丑章句上','公孙丑章句下','滕文公章句上','滕文公章句下','离娄章句上','离娄章句下','万章章句上','万章章句下','告子章句上','告子章句下','尽心章句上','尽心章句下']

const ZHUANGZI: Record<string, string[]> = {
  '内篇': ['逍遥游','齐物论','养生主','人间世','德充符','大宗师','应帝王'],
  '外篇': ['骈拇','马蹄','胠箧','在宥','天地','天道','天运','刻意','缮性','秋水','至乐','达生','山木','田子方','知北游'],
  '杂篇': ['庚桑楚','徐无鬼','则阳','外物','寓言','让王','盗跖','说剑','渔父','列御寇','天下'],
}

async function importBook(source: string, chapters: string[]) {
  const existingRes = await fetch(DB)
  const existingTitles = new Set((existingRes.ok ? await existingRes.json() as any[] : []).map((t: any) => t.title))
  let count = 0
  for (const ch of chapters) {
    const title = `${source}·${ch}`
    if (existingTitles.has(title)) { console.log(`  ⏭ ${title}`); continue }
    console.log(`  📥 ${title}`)
    try {
      const content = await buildChapter(source, ch)
      if (content.length < 30) { console.log(`  ⚠ ${title}: ${content.length}字`); continue }
      const r = await fetch(DB, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, source, content }) })
      if (r.ok) { const d = await r.json() as any; console.log(`  ✅ ${title} (${content.length}字) → id=${d.id}`); count++ }
      else { const e = await r.json().catch(()=>({error:'unknown'})) as any; console.error(`  ❌ ${e.error}`) }
    } catch (err) { console.error(`  ❌ ${(err as Error).message}`) }
    await sleep(500)
  }
  return count
}

async function main() {
  console.log('=== 全文导入：孟子、庄子 ===\n')

  // 删除旧的片段版
  const existing = (await fetch(DB).then(r => r.ok ? r.json() : [])) as any[]
  for (const t of existing) {
    if (!t || !t.content) continue
    if ((t.source === '孟子' || t.source === '庄子') && t.content.length < 2000) {
      await fetch(`${DB}/${t.id}`, { method: 'DELETE' })
      console.log(`  🗑 ${t.title}`)
    }
  }

  console.log('\n📂 孟子 (14篇)')
  await importBook('孟子', MENGZI)

  console.log('\n📂 庄子')
  for (const [part, chs] of Object.entries(ZHUANGZI)) {
    console.log(`\n  📁 ${part} (${chs.length}篇)`)
    await importBook('庄子', chs)
  }

  console.log('\n=== 🎉 完成 ===')
}

main().catch(console.error)
