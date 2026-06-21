import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Search } from 'lucide-react'

interface PersonItem {
  id: string; name: string; fullName: string | null; title: string | null; group: string
}

const GROUP_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  emperor:  { label: '帝王', color: 'bg-amber-400', bg: 'bg-amber-50' },
  royal:    { label: '皇室', color: 'bg-pink-400', bg: 'bg-pink-50' },
  official: { label: '臣官', color: 'bg-blue-400', bg: 'bg-blue-50' },
  enemy:    { label: '敌对', color: 'bg-red-400', bg: 'bg-red-50' },
  other:    { label: '其他', color: 'bg-gray-300', bg: 'bg-gray-50' },
}

const FILTERS = ['全部', '帝王', '皇室', '臣官', '敌对', '其他'] as const

export default function PersonListPage() {
  const [persons, setPersons] = useState<PersonItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('全部')
  const [search, setSearch] = useState('')

  useEffect(() => {
    api.getPersons().then(setPersons).catch(console.error).finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    let list = persons
    if (filter !== '全部') {
      const groupKey = Object.entries(GROUP_CONFIG).find(([, v]) => v.label === filter)?.[0]
      if (groupKey) list = list.filter(p => p.group === groupKey)
    }
    if (search.trim()) {
      const q = search.trim()
      list = list.filter(p => p.name.includes(q) || (p.fullName || '').includes(q) || (p.title || '').includes(q))
    }
    return list
  }, [persons, filter, search])

  if (loading) return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-white">
        <div className="max-w-5xl mx-auto px-8 py-12 text-center">
          <Skeleton className="w-32 h-3 mx-auto mb-4" />
          <Skeleton className="w-56 h-9 mx-auto mb-3" />
          <Skeleton className="w-72 h-4 mx-auto mb-8" />
          <div className="flex justify-center gap-2"><Skeleton className="w-16 h-7 rounded-full" /><Skeleton className="w-16 h-7 rounded-full" /><Skeleton className="w-16 h-7 rounded-full" /></div>
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-5 border border-border rounded-lg">
              <Skeleton className="w-3/4 h-5 mb-2" />
              <Skeleton className="w-1/2 h-3" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="border-b border-border bg-white">
        <div className="max-w-5xl mx-auto px-8 py-16 text-center">
          <p className="text-xs tracking-[0.3em] text-stone-gray uppercase mb-4">Historical Figures</p>
          <h1 className="text-4xl font-serif text-ink mb-3 tracking-wide">人物志</h1>
          <p className="text-stone-gray text-sm mb-8">历史长河中的人与事</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-8 py-10">
        {/* 筛选 + 搜索 */}
        <div className="flex items-center justify-between mb-8 gap-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            {FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3.5 py-1.5 text-[13px] font-medium rounded-full transition-all ${
                  filter === f
                    ? 'bg-bamboo text-white shadow-sm'
                    : 'text-stone-gray hover:text-ink hover:bg-muted'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="relative w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-gray" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索人物..."
              className="pl-9 h-9 text-[13px] rounded-full border-border focus-visible:ring-bamboo"
            />
          </div>
        </div>

        {/* 人物卡片 */}
        {filtered.length === 0 ? (
          <p className="text-center text-stone-gray text-sm py-16">暂无人物数据</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((p) => {
              const cfg = GROUP_CONFIG[p.group] || GROUP_CONFIG.other
              return (
                <Link key={p.id} to={`/persons/${p.id}`}>
                  <Card className="border-border hover:border-bamboo/20 hover:shadow-sm transition-all cursor-pointer overflow-hidden">
                    <div className="flex">
                      <div className={`w-1 shrink-0 ${cfg.color}`} />
                      <CardContent className="flex-1 py-4 px-5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-serif text-ink font-semibold text-[15px] leading-snug">
                              {p.name}
                            </h3>
                            {p.title && <p className="text-[12px] text-stone-gray mt-0.5 truncate">{p.title}</p>}
                          </div>
                          <Badge variant="outline" className={`text-[10px] shrink-0 border-0 ${cfg.bg}`}>
                            {cfg.label}
                          </Badge>
                        </div>
                      </CardContent>
                    </div>
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
