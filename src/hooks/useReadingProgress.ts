const STORAGE_KEY = 'historyviz_reading_progress'

export interface ReadingProgress {
  textId: number
  title: string
  scrollPercent: number
  updatedAt: string
}

export function useReadingProgress() {
  function getAll(): ReadingProgress[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as ReadingProgress[]) : []
    } catch {
      return []
    }
  }

  function getRecent(n: number): ReadingProgress[] {
    return getAll()
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, n)
  }

  function save(textId: number, title: string, scrollPercent: number): void {
    const all = getAll().filter(p => p.textId !== textId)
    all.push({
      textId,
      title,
      scrollPercent: Math.round(scrollPercent),
      updatedAt: new Date().toISOString(),
    })
    all.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, 10)))
  }

  function get(textId: number): ReadingProgress | undefined {
    return getAll().find(p => p.textId === textId)
  }

  function clear(textId: number): void {
    const all = getAll().filter(p => p.textId !== textId)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all))
  }

  return { getAll, getRecent, save, get, clear }
}
