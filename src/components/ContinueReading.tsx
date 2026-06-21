import { useReadingProgress } from '@/hooks/useReadingProgress'
import { Link } from 'react-router-dom'
import { BookOpen, Clock } from 'lucide-react'

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return '刚刚'
  if (min < 60) return `${min} 分钟前`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} 天前`
  return new Date(iso).toLocaleDateString('zh-CN')
}

export default function ContinueReading() {
  const { getRecent } = useReadingProgress()
  const recent = getRecent(3)

  if (recent.length === 0) return null

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-3">
        <Clock className="w-4 h-4 text-bamboo" />
        <h2 className="text-[14px] font-medium text-ink">继续阅读</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {recent.map(p => (
          <Link
            key={p.textId}
            to={`/texts/${p.textId}`}
            className="group p-4 rounded-lg border border-border bg-white hover:border-bamboo/30 hover:bg-bamboo-light/10 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-md bg-bamboo-light text-bamboo group-hover:bg-bamboo group-hover:text-white transition-colors shrink-0">
                <BookOpen className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-ink group-hover:text-bamboo transition-colors truncate">
                  {p.title}
                </div>
                <div className="mt-1.5">
                  <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-bamboo rounded-full transition-all"
                      style={{ width: `${p.scrollPercent}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-[10px] text-stone-gray">{p.scrollPercent}%</span>
                  <span className="text-[10px] text-stone-gray">{timeAgo(p.updatedAt)}</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
