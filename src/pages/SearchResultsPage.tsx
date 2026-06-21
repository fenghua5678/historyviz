import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Search, BookOpen, Users, Clock, Loader2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import type { SearchResults } from '@/types'

function highlightText(text: string, query: string) {
  if (!query || !text) return text
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return text.replace(regex, '<mark class="bg-amber-200 text-ink rounded-sm px-0.5">$1</mark>')
}

const SCOPES = [
  { key: 'all', label: '全部' },
  { key: 'texts', label: '典籍' },
  { key: 'persons', label: '人物' },
  { key: 'events', label: '事件' },
] as const

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') || ''
  const scope = searchParams.get('scope') || 'all'

  const [inputValue, setInputValue] = useState(q)
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setInputValue(q)
    if (!q.trim()) { setResults(null); return }

    setLoading(true)
    setError('')
    api.search(q.trim(), scope)
      .then(data => setResults(data as SearchResults))
      .catch(err => setError(err.message || '搜索失败'))
      .finally(() => setLoading(false))
  }, [q, scope])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (inputValue.trim()) {
      setSearchParams({ q: inputValue.trim(), scope })
    }
  }

  function switchScope(s: string) {
    setSearchParams({ q, scope: s })
  }

  const totalCount = results
    ? results.texts.length + results.persons.length + results.events.length
    : 0

  return (
    <div className="max-w-4xl mx-auto px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-serif text-ink mb-1">全文搜索</h1>
        <p className="text-[13px] text-stone-gray">在全部典籍、人物、事件中搜索关键词</p>
      </div>

      <form onSubmit={handleSearch} className="mb-6">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-gray" />
            <Input
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              placeholder="输入关键词..."
              className="pl-9 h-10"
            />
          </div>
          <Button type="submit" className="bg-bamboo hover:bg-bamboo-deep text-white h-10">
            搜索
          </Button>
        </div>
      </form>

      <div className="flex gap-2 mb-6">
        {SCOPES.map(s => (
          <button
            key={s.key}
            onClick={() => switchScope(s.key)}
            className={`px-3 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
              scope === s.key
                ? 'bg-bamboo text-white'
                : 'bg-muted text-stone-gray hover:text-ink hover:bg-bamboo-light/50'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center gap-3 py-12 justify-center text-stone-gray">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span className="text-[13px]">搜索中...</span>
        </div>
      )}

      {error && (
        <div className="py-12 text-center text-[13px] text-vermillion">{error}</div>
      )}

      {!loading && !error && !q.trim() && (
        <div className="py-16 text-center text-stone-gray">
          <Search className="w-8 h-8 mx-auto mb-3 opacity-20" />
          <p className="text-[14px]">在上方输入关键词开始搜索</p>
        </div>
      )}

      {!loading && !error && q.trim() && results && totalCount === 0 && (
        <div className="py-16 text-center text-stone-gray">
          <p className="text-[14px]">未找到与「{q}」相关的结果</p>
        </div>
      )}

      {!loading && !error && results && totalCount > 0 && (
        <div>
          <p className="text-[12px] text-stone-gray mb-4">找到 {totalCount} 条结果</p>

          {(scope === 'all' || scope === 'texts') && results.texts.length > 0 && (
            <section className="mb-8">
              <h2 className="flex items-center gap-2 text-[14px] font-medium text-ink mb-3">
                <BookOpen className="w-4 h-4 text-bamboo" />
                典籍 ({results.texts.length})
              </h2>
              <div className="space-y-2">
                {results.texts.map(t => (
                  <Link
                    key={`t-${t.id}`}
                    to={`/texts/${t.id}?highlight=${encodeURIComponent(q.trim())}`}
                    className="block p-4 rounded-lg border border-border bg-white hover:border-bamboo/30 hover:bg-bamboo-light/10 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[14px] font-medium text-ink">{t.title}</span>
                      {t.source && <Badge variant="outline" className="text-[10px]">{t.source}</Badge>}
                      <span className="text-[10px] text-stone-gray">匹配: {t.matchField}</span>
                    </div>
                    <p
                      className="text-[13px] text-stone-gray leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: highlightText(t.context, q.trim()) }}
                    />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(scope === 'all' || scope === 'persons') && results.persons.length > 0 && (
            <section className="mb-8">
              <h2 className="flex items-center gap-2 text-[14px] font-medium text-ink mb-3">
                <Users className="w-4 h-4 text-amber-600" />
                人物 ({results.persons.length})
              </h2>
              <div className="space-y-2">
                {results.persons.map(p => (
                  <Link
                    key={`p-${p.id}`}
                    to={`/persons/${p.id}?highlight=${encodeURIComponent(q.trim())}`}
                    className="block p-4 rounded-lg border border-border bg-white hover:border-bamboo/30 hover:bg-bamboo-light/10 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[14px] font-medium text-ink">{p.name}</span>
                      <span className="text-[10px] text-stone-gray">匹配: {p.matchField}</span>
                    </div>
                    {p.context && (
                      <p
                        className="text-[13px] text-stone-gray leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: highlightText(p.context, q.trim()) }}
                      />
                    )}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(scope === 'all' || scope === 'events') && results.events.length > 0 && (
            <section className="mb-8">
              <h2 className="flex items-center gap-2 text-[14px] font-medium text-ink mb-3">
                <Clock className="w-4 h-4 text-blue-600" />
                事件 ({results.events.length})
              </h2>
              <div className="space-y-2">
                {results.events.map(e => (
                  <div key={`ev-${e.id}`} className="p-4 rounded-lg border border-border bg-white">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[14px] font-medium text-ink">{e.title}</span>
                      <span className="text-[10px] text-stone-gray">匹配: {e.matchField}</span>
                      {e.textId && (
                        <Link to={`/texts/${e.textId}?tab=timeline`} className="text-[11px] text-bamboo hover:underline ml-auto">
                          查看时间线 →
                        </Link>
                      )}
                    </div>
                    <p
                      className="text-[13px] text-stone-gray leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: highlightText(e.context, q.trim()) }}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
