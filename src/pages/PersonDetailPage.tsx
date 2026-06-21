import { useEffect, useState, useMemo } from 'react'
import { useParams, Link, useSearchParams } from 'react-router-dom'
import { api } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { ChevronLeft, Link2 } from 'lucide-react'

interface PersonDetail {
  id: string; name: string; fullName: string | null; title: string | null; group: string
  description: string | null; dynasty: string | null; birthYear: string | null; deathYear: string | null
  office: string | null; location: string | null; origin: string | null
  relationsFrom: Array<{ id: string; toId: string; otherName: string; typeLabel: string; description: string | null }>
  relationsTo: Array<{ id: string; fromId: string; otherName: string; typeLabel: string; description: string | null }>
}

const GROUP_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  emperor:  { label: '帝王', color: 'text-amber-600', bg: 'bg-amber-50' },
  royal:    { label: '皇室', color: 'text-pink-600', bg: 'bg-pink-50' },
  official: { label: '臣官', color: 'text-blue-600', bg: 'bg-blue-50' },
  enemy:    { label: '敌对', color: 'text-red-600', bg: 'bg-red-50' },
  other:    { label: '其他', color: 'text-gray-600', bg: 'bg-gray-50' },
}

function highlightHtml(text: string | null, keyword: string) {
  if (!text || !keyword) return text
  const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return text.replace(new RegExp(`(${escaped})`, 'g'), '<mark class="bg-amber-200 text-ink rounded-sm px-0.5">$1</mark>')
}

export default function PersonDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const highlight = searchParams.get('highlight') || ''
  const [person, setPerson] = useState<PersonDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    api.getPerson(id).then(setPerson).catch(console.error).finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="max-w-3xl mx-auto px-8 py-10">
      <Skeleton className="w-24 h-4 mb-8" />
      <div className="border border-border rounded-lg p-8 space-y-6">
        <div className="flex items-start gap-4">
          <Skeleton className="w-14 h-14 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="w-32 h-7" />
            <Skeleton className="w-24 h-4" />
          </div>
        </div>
        <Skeleton className="w-full h-16" />
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-6" />
          ))}
        </div>
      </div>
    </div>
  )
  if (!person) return <div className="p-8 text-center text-stone-gray text-sm">人物不存在</div>

  const cfg = GROUP_CONFIG[person.group] || GROUP_CONFIG.other
  const allRelations = [
    ...person.relationsFrom.map(r => ({ dir: '→', otherId: r.toId, otherName: r.otherName, label: r.typeLabel, desc: r.description })),
    ...person.relationsTo.map(r => ({ dir: '←', otherId: r.fromId, otherName: r.otherName, label: r.typeLabel, desc: r.description })),
  ]

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-8 py-10">
        <Link to="/persons" className="inline-flex items-center gap-1.5 text-stone-gray hover:text-ink text-sm mb-8 transition-colors">
          <ChevronLeft className="w-4 h-4" />
          返回人物列表
        </Link>

        <Card className="border-border shadow-sm overflow-hidden">
          {/* 头部 */}
          <div className="px-8 pt-8 pb-6 border-b border-border">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-full bg-bamboo-light flex items-center justify-center text-2xl font-serif text-bamboo-deep shrink-0">
                {person.name.charAt(0)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl font-serif font-semibold text-ink">{person.name}</h1>
                  <Badge className={`text-[11px] border-0 ${cfg.bg} ${cfg.color}`}>{cfg.label}</Badge>
                </div>
                {person.fullName && <p className="text-stone-gray text-sm mb-0.5">{person.fullName}</p>}
                {person.title && <p className="text-stone-gray text-[13px]">{person.title}</p>}
              </div>
            </div>
          </div>

          <CardContent className="p-8 space-y-6">
            {/* 描述 */}
            {person.description && (
              <p
                className="text-[15px] leading-relaxed font-serif text-ink"
                dangerouslySetInnerHTML={{ __html: highlightHtml(person.description, highlight) || person.description }}
              />
            )}

            {/* 信息网格 */}
            {(person.dynasty || person.office || person.origin || person.location || person.birthYear || person.deathYear) && (
              <div className="grid grid-cols-2 gap-x-8 gap-y-3 py-2">
                {person.dynasty && <InfoRow label="朝代" value={person.dynasty} />}
                {person.office && <InfoRow label="官职" value={person.office} />}
                {person.origin && <InfoRow label="籍贯" value={person.origin} />}
                {person.location && <InfoRow label="活动地" value={person.location} />}
                {person.birthYear && <InfoRow label="出生" value={person.birthYear} />}
                {person.deathYear && <InfoRow label="去世" value={person.deathYear} />}
              </div>
            )}

            {/* 关系 */}
            <div className="pt-4 border-t border-border">
              <h3 className="text-sm font-medium text-ink flex items-center gap-2 mb-4">
                <Link2 className="w-4 h-4 text-bamboo" />
                人物关系
              </h3>
              {allRelations.length === 0 ? (
                <p className="text-sm text-stone-gray">暂无关系记录</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {allRelations.map((r, i) => (
                    <Link
                      key={i}
                      to={`/persons/${r.otherId}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-[13px] hover:bg-bamboo-light hover:border-bamboo/30 transition-colors"
                    >
                      <span className="text-stone-gray text-[11px]">{r.dir}</span>
                      <span className="text-ink">{r.otherName}</span>
                      <span className="text-stone-gray">·</span>
                      <span className="text-bamboo-deep font-medium">{r.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-[11px] text-stone-gray block mb-0.5">{label}</span>
      <span className="text-[13px] text-ink">{value}</span>
    </div>
  )
}
