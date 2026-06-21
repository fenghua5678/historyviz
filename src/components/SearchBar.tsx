import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, BookOpen, Users, Clock, Loader2, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import type { SearchResults } from '@/types'

function highlightText(text: string, query: string) {
  if (!query || !text) return text
  const idx = text.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return text
  const start = Math.max(0, idx - 20)
  const end = Math.min(text.length, idx + query.length + 20)
  let snippet = text.slice(start, end)
  if (start > 0) snippet = '…' + snippet
  if (end < text.length) snippet = snippet + '…'
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return snippet.replace(regex, '<mark class="bg-amber-200 text-ink rounded-sm px-0.5">$1</mark>')
}

export default function SearchBar() {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()
  const navigate = useNavigate()

  const allItems = results
    ? [
        ...results.texts.map(t => ({ ...t, kind: 'text' as const, name: t.title, link: `/texts/${t.id}` })),
        ...results.persons.map(p => ({ ...p, kind: 'person' as const, link: `/persons/${p.id}` })),
        ...results.events.map(e => ({ ...e, kind: 'event' as const, name: e.title, link: `/texts/${e.textId}?tab=timeline` })),
      ]
    : []

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) { setResults(null); return }
    setLoading(true)
    try {
      const data = await api.search(q)
      setResults(data as SearchResults)
      setSelectedIndex(0)
    } catch {
      setResults(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (query.trim().length < 2) { setResults(null); return }
    debounceRef.current = setTimeout(() => doSearch(query.trim()), 300)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [query, doSearch])

  const close = useCallback(() => {
    setClosing(true)
    setTimeout(() => {
      setOpen(false)
      setClosing(false)
      setQuery('')
      setResults(null)
      setSelectedIndex(0)
    }, 150)
  }, [])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setOpen(true)
      }
      if (e.key === 'Escape' && open) {
        e.preventDefault()
        close()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, close])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
  }, [open])

  // Scroll selected item into view
  useEffect(() => {
    if (!listRef.current || allItems.length === 0) return
    const items = listRef.current.querySelectorAll('[data-search-item]')
    if (items[selectedIndex]) {
      items[selectedIndex].scrollIntoView({ block: 'nearest' })
    }
  }, [selectedIndex, allItems.length])

  function handleItemKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, allItems.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (allItems[selectedIndex]) {
        handleSelect(allItems[selectedIndex])
      }
    }
  }

  function handleSelect(item: typeof allItems[0]) {
    const q = query.trim()
    close()
    if (item.kind === 'event') {
      navigate(`/search?q=${encodeURIComponent(q)}`)
    } else if (item.kind === 'text') {
      navigate(`/texts/${item.id}?highlight=${encodeURIComponent(q)}`)
    } else {
      navigate(`/persons/${item.id}?highlight=${encodeURIComponent(q)}`)
    }
  }

  const iconForKind = (kind: string) => {
    switch (kind) {
      case 'text': return <BookOpen className="w-3.5 h-3.5 text-bamboo opacity-70" />
      case 'person': return <Users className="w-3.5 h-3.5 text-amber-600 opacity-70" />
      case 'event': return <Clock className="w-3.5 h-3.5 text-blue-600 opacity-70" />
      default: return null
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        className="flex items-center gap-2 h-8 px-3 rounded-md border border-border bg-background text-[13px] text-stone-gray hover:text-ink hover:border-bamboo/50 transition-colors min-w-[180px]"
        onClick={() => setOpen(true)}
      >
        <Search className="w-3.5 h-3.5 opacity-50" />
        <span className="flex-1 text-left">搜索典故、人物...</span>
        <kbd className="text-[10px] text-stone-gray/60 border border-border rounded px-1 py-0.5 leading-none">Ctrl+K</kbd>
      </button>

      {open && (
        <div
          className={`fixed inset-0 z-50 bg-black/20 transition-opacity duration-200 ${closing ? 'opacity-0' : 'opacity-100'}`}
          onClick={close}
        >
          <div
            className={`fixed top-[15%] left-1/2 -translate-x-1/2 w-[480px] max-h-[500px] bg-white rounded-lg shadow-xl border border-border overflow-hidden flex flex-col transition-all duration-200 ${closing ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
              <Search className="w-4 h-4 opacity-40 shrink-0" />
              <Input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleItemKeyDown}
                placeholder="搜索典籍、人物、事件..."
                className="border-0 shadow-none h-8 text-[13px] px-0 focus-visible:ring-0"
              />
              {loading && <Loader2 className="w-4 h-4 animate-spin opacity-40 shrink-0" />}
              <button
                onClick={close}
                className="shrink-0 p-0.5 rounded hover:bg-muted text-stone-gray hover:text-ink transition-colors"
                title="关闭 (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div ref={listRef} className="overflow-y-auto max-h-[400px]">
              {!query.trim() && (
                <div className="px-4 py-8 text-center text-[13px] text-stone-gray">
                  输入关键词搜索（至少2个字符），或按 <kbd className="text-[10px] border border-border rounded px-1">Enter</kbd> 查看完整搜索结果
                </div>
              )}

              {query.trim().length === 1 && (
                <div className="px-4 py-8 text-center text-[13px] text-stone-gray">请至少输入2个字符</div>
              )}

              {query.trim().length >= 2 && !loading && !results && (
                <div className="px-4 py-8 text-center text-[13px] text-stone-gray">未找到相关结果</div>
              )}

              {query.trim().length >= 2 && !loading && results && allItems.length === 0 && (
                <div className="px-4 py-8 text-center text-[13px] text-stone-gray">未找到"{query.trim()}"相关的结果</div>
              )}

              {allItems.length > 0 && (
                <div>
                  {results!.texts.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-[11px] font-medium text-stone-gray bg-bamboo-light/50">典籍</div>
                      {results!.texts.map((t, i) => (
                        <button
                          key={`t-${t.id}`}
                          data-search-item
                          className={`w-full text-left px-3 py-2 text-[13px] hover:bg-bamboo-light/30 transition-colors flex items-start gap-2.5 ${i === selectedIndex ? 'bg-bamboo-light/40' : ''}`}
                          onClick={() => handleSelect({ ...t, kind: 'text', link: `/texts/${t.id}` })}
                          onMouseEnter={() => setSelectedIndex(i)}
                        >
                          {iconForKind('text')}
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-ink text-[13px]">{t.title}</div>
                            <div className="text-[11px] text-stone-gray mt-0.5">
                              {t.matchField} · <span dangerouslySetInnerHTML={{ __html: highlightText(t.context, query.trim()) }} />
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {results!.persons.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-[11px] font-medium text-stone-gray bg-amber-50/50 border-t border-border">人物</div>
                      {results!.persons.map((p, i) => {
                        const globalIdx = (results?.texts.length || 0) + i
                        return (
                          <button
                            key={`p-${p.id}`}
                            data-search-item
                            className={`w-full text-left px-3 py-2 text-[13px] hover:bg-bamboo-light/30 transition-colors flex items-start gap-2.5 ${globalIdx === selectedIndex ? 'bg-bamboo-light/40' : ''}`}
                            onClick={() => handleSelect({ ...p, kind: 'person', link: `/persons/${p.id}` })}
                            onMouseEnter={() => setSelectedIndex(globalIdx)}
                          >
                            {iconForKind('person')}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-ink text-[13px]">{p.name}</div>
                              <div className="text-[11px] text-stone-gray mt-0.5">
                                {p.matchField} · <span dangerouslySetInnerHTML={{ __html: highlightText(p.context, query.trim()) }} />
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {results!.events.length > 0 && (
                    <div>
                      <div className="px-3 py-1.5 text-[11px] font-medium text-stone-gray bg-blue-50/50 border-t border-border">事件</div>
                      {results!.events.map((e, i) => {
                        const globalIdx = (results?.texts.length || 0) + (results?.persons.length || 0) + i
                        return (
                          <button
                            key={`ev-${e.id}`}
                            data-search-item
                            className={`w-full text-left px-3 py-2 text-[13px] hover:bg-bamboo-light/30 transition-colors flex items-start gap-2.5 ${globalIdx === selectedIndex ? 'bg-bamboo-light/40' : ''}`}
                            onClick={() => handleSelect({ ...e, kind: 'event', link: `/search?q=${encodeURIComponent(query.trim())}` })}
                            onMouseEnter={() => setSelectedIndex(globalIdx)}
                          >
                            {iconForKind('event')}
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-ink text-[13px]">{e.title}</div>
                              <div className="text-[11px] text-stone-gray mt-0.5">
                                {e.matchField} · <span dangerouslySetInnerHTML={{ __html: highlightText(e.context, query.trim()) }} />
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  <div className="px-3 py-2 border-t border-border text-center">
                    <button
                      className="text-[12px] text-bamboo hover:text-bamboo-deep transition-colors"
                      onClick={() => { close(); navigate(`/search?q=${encodeURIComponent(query.trim())}`) }}
                    >
                      查看全部搜索结果 &rarr;
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
