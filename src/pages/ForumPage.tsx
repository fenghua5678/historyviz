import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/lib/api'
import { MessageSquare, Plus, ArrowRight, Clock } from 'lucide-react'

interface Category { id: number; name: string; icon: string; desc: string | null; postCount: number }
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

export default function ForumPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [latestPosts, setLatestPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.getForumCategories(),
      api.getForumPosts(undefined, 1),
    ]).then(([cats, data]: [any, any]) => {
      setCategories(cats)
      setLatestPosts(data.posts.slice(0, 10))
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="max-w-4xl mx-auto px-8 py-16 text-center text-stone-gray text-sm">加载中...</div>

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-white">
        <div className="max-w-4xl mx-auto px-8 py-12 text-center">
          <p className="text-[11px] tracking-[0.3em] text-stone-gray uppercase mb-3">Community Forum</p>
          <h1 className="text-3xl font-serif text-ink mb-2 tracking-wide">论坛</h1>
          <p className="text-stone-gray text-[15px] mb-6">以文会友，以友辅仁</p>
          <Link to="/forum/new" className="inline-flex items-center gap-2 px-5 py-2.5 bg-bamboo text-white text-sm rounded-full hover:bg-bamboo-deep transition-colors">
            <Plus className="w-4 h-4" />发帖
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8 py-10">
        {/* 分类卡片 */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-10">
          {categories.map(cat => (
            <Link key={cat.id} to={`/forum/category/${cat.id}`}
              className="p-4 rounded-xl border border-border bg-white hover:border-bamboo/30 hover:bg-bamboo-light/10 transition-colors text-center group">
              <div className="text-2xl mb-2">{cat.icon}</div>
              <div className="text-sm font-medium text-ink group-hover:text-bamboo transition-colors">{cat.name}</div>
              <div className="text-[11px] text-stone-gray mt-1">{cat.postCount} 帖</div>
            </Link>
          ))}
        </div>

        {/* 最新帖子 */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-4 h-4 text-bamboo" />
            <h2 className="text-base font-medium text-ink">最新讨论</h2>
          </div>
          {latestPosts.length === 0 ? (
            <p className="text-sm text-stone-gray py-8 text-center">暂无帖子，来发第一个吧</p>
          ) : (
            <div className="space-y-1">
              {latestPosts.map(p => (
                <Link key={p.id} to={`/forum/post/${p.id}`}
                  className="flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-bamboo-light/20 transition-colors group">
                  <MessageSquare className="w-4 h-4 text-stone-gray/40 group-hover:text-bamboo shrink-0" />
                  <span className="flex-1 text-sm text-ink group-hover:text-bamboo transition-colors truncate">{p.title}</span>
                  <span className="text-[11px] text-stone-gray bg-muted px-2 py-0.5 rounded-full shrink-0">{p.category.name}</span>
                  <span className="text-[12px] text-stone-gray shrink-0">{p.author}</span>
                  <span className="text-[11px] text-stone-gray/60 shrink-0">{timeAgo(p.createdAt)}</span>
                  <span className="text-[12px] text-bamboo shrink-0">{p.replyCount} 回复</span>
                </Link>
              ))}
              <Link to="/forum/posts" className="flex items-center justify-center gap-1 py-3 text-[12px] text-stone-gray hover:text-ink transition-colors">
                查看全部 <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
