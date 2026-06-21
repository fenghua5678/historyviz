const STORAGE_KEY = 'historyviz_character_bank'
const MAX_ENTRIES = 500

// 常见字黑名单：收录时自动跳过
const COMMON_CHARS = new Set([
  '之乎者也矣焉哉', '曰云言语谓说', '而乃则其以因', '於于与及且若',
  '不无非勿莫未', '人天地君臣父子母兄弟', '大小上下中内外',
  '一二三四五六七八九十百千万',
  '年月日时古今今昔', '行立坐卧起止出入来去',
  '见闻知思欲求使得', '善恶美丑高下长短', '王公侯伯子男将相',
  '国家城邑都邑乡里', '衣食住行金玉丝竹', '山川河海风雨雷',
  '东西南北前后左右', '春夏秋冬寒暑温凉', '礼乐刑罚德政令',
  '帝尧舜禹汤文武', '仁义礼智信忠孝', '道德法术势名实',
].join('').split(''))

// 额外排除的常见文言虚词和人名用字
const EXTRA_COMMON = new Set([
  ...'为所有在到我他她它是个要会可以就还对当从被把向给与及吗呢吧啊哦嗯但只虽然如果因为所以不过还是然后',
  ...'请问您谢谢歉对不起了再见面候',
  ...'那这哪里怎什么谁何如可',
  ...'太最更好新老长明高兴爱恨',
  ...'身首心手目口耳目手足发',
])
EXTRA_COMMON.forEach(c => COMMON_CHARS.add(c))

export interface CharacterEntry {
  character: string
  pinyin: string
  meaning: string
  sourceText: string
  sourceTextId: number
  addedAt: string
  reviewCount: number
  lastReviewAt: string | null
  difficulty: 1 | 2 | 3
}

export function useCharacterBank() {
  function getAll(): CharacterEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch { return [] }
  }

  function add(entry: Omit<CharacterEntry, 'addedAt' | 'reviewCount' | 'lastReviewAt' | 'difficulty'>) {
    if (COMMON_CHARS.has(entry.character) || entry.character.length > 2) return false
    const all = getAll()
    if (all.find(e => e.character === entry.character)) return false
    all.push({
      ...entry,
      addedAt: new Date().toISOString(),
      reviewCount: 0,
      lastReviewAt: null,
      difficulty: 1 as const,
    })
    all.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime())
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, MAX_ENTRIES)))
    return true
  }

  function parseAndAdd(annotateResult: string, sourceTitle: string, sourceTextId: number): number {
    const regex = /(\S+)（([^）]+)）：(.+)/g
    let count = 0
    let match: RegExpExecArray | null
    while ((match = regex.exec(annotateResult)) !== null) {
      if (add({
        character: match[1],
        pinyin: match[2],
        meaning: match[3],
        sourceText: sourceTitle,
        sourceTextId,
      })) count++
    }
    return count
  }

  function markReviewed(character: string, difficulty: 1 | 2 | 3) {
    const all = getAll()
    const entry = all.find(e => e.character === character)
    if (!entry) return
    entry.reviewCount += 1
    entry.difficulty = difficulty
    entry.lastReviewAt = new Date().toISOString()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
  }

  function getDueCards(limit = 20): CharacterEntry[] {
    return getAll()
      .sort((a, b) => {
        const aTime = a.lastReviewAt ? new Date(a.lastReviewAt).getTime() : 0
        const bTime = b.lastReviewAt ? new Date(b.lastReviewAt).getTime() : 0
        return aTime - bTime
      })
      .slice(0, limit)
  }

  function getStats() {
    const all = getAll()
    return {
      total: all.length,
      reviewed: all.filter(e => e.reviewCount > 0).length,
      mastered: all.filter(e => e.reviewCount >= 3 && e.difficulty === 1).length,
    }
  }

  function remove(character: string) {
    const all = getAll().filter(e => e.character !== character)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
  }

  function clearAll() {
    localStorage.removeItem(STORAGE_KEY)
  }

  return { getAll, add, parseAndAdd, markReviewed, getDueCards, getStats, remove, clearAll }
}
