import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { ChevronLeft, MessageSquare, Plus } from 'lucide-react'

interface Post { id: number; title: string; author: string; createdAt: string; replyCount: number; category: { id: number; name: string } }

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 5) return '刚刚'
  if (min < 60) return `${min} 分钟前`
  const hours = Math.floor(min / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} 天前`
  return new Date(iso).toLocaleDateString('zh-CN')
}

export default function ForumListPage() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const [posts, setPosts] = useState<Post[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const catId = categoryId ? parseInt(categoryId) : undefined

  useEffect(() => {
    setLoading(true)
    api.getForumPosts(catId, page).then((data: any) => {
      setPosts(data.posts)
      setTotal(data.total)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [catId, page])

  const title = catId ? '分类帖子' : '全部帖子'

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-8 py-10">
        <div className="flex items-center justify-between mb-6">
          <Link to="/forum" className="inline-flex items-center gap-1.5 text-stone-gray hover:text-ink text-sm transition-colors">
            <ChevronLeft className="w-4 h-4" />返回论坛
          </Link>
          <Link to="/forum/new" className="inline-flex items-center gap-1.5 text-[13px] text-bamboo hover:text-bamboo-deep transition-colors">
            <Plus className="w-4 h-4" />发帖
          </Link>
        </div>

        <h1 className="text-lg font-serif font-semibold text-ink mb-6">{title}</h1>

        {loading ? (
          <p className="text-center text-stone-gray text-sm py-16">加载中...</p>
        ) : posts.length === 0 ? (
          <p className="text-center text-stone-gray text-sm py-16">暂无帖子</p>
        ) : (
          <div className="space-y-1">
            {posts.map(p => (
              <Link key={p.id} to={`/forum/post/${p.id}`}
                className="flex items-center gap-4 px-4 py-3 rounded-lg bg-white border border-border hover:border-bamboo/20 hover:bg-bamboo-light/5 transition-colors group">
                <MessageSquare className="w-4 h-4 text-stone-gray/40 group-hover:text-bamboo shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-ink group-hover:text-bamboo transition-colors truncate">{p.title}</div>
                  <div className="text-[11px] text-stone-gray mt-0.5">{p.author} · {timeAgo(p.createdAt)}</div>
                </div>
                <span className="text-[11px] text-stone-gray bg-muted px-2 py-0.5 rounded-full shrink-0">{p.category.name}</span>
                <span className="text-[12px] text-bamboo shrink-0">{p.replyCount} 回复</span>
              </Link>
            ))}
          </div>
        )}

        {total > 20 && (
          <div className="flex justify-center gap-2 mt-6">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="text-[13px] px-3 py-1.5 rounded border border-border disabled:opacity-30">上一页</button>
            <span className="text-[13px] text-stone-gray px-3 py-1.5">{page} / {Math.ceil(total / 20)}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / 20)}
              className="text-[13px] px-3 py-1.5 rounded border border-border disabled:opacity-30">下一页</button>
          </div>
        )}
      </div>
    </div>
  )
}
