import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ChevronLeft, Send, Trash2, MessageSquare, Heart, Share2 } from 'lucide-react'
import { toast } from 'sonner'

interface Reply { id: number; content: string; author: string; createdAt: string }
interface Post { id: number; title: string; content: string; author: string; likes: number; createdAt: string; category: { id: number; name: string }; replies: Reply[] }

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

function getUser(): { username: string; role: string } | null {
  const token = localStorage.getItem('token')
  if (!token) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1]))
    return { username: payload.username || '', role: payload.role || 'user' }
  } catch { return null }
}

export default function ForumPostPage() {
  const { id } = useParams<{ id: string }>()
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [replyContent, setReplyContent] = useState('')
  const [replyAuthor, setReplyAuthor] = useState(() => localStorage.getItem('forum_author') || '')
  const [submitting, setSubmitting] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<'post' | { replyId: number } | null>(null)
  const getLikedPosts = (): number[] => {
    try { return JSON.parse(localStorage.getItem('forum_liked_posts') || '[]') }
    catch { return [] }
  }
  const [liked, setLiked] = useState(() => id ? getLikedPosts().includes(parseInt(id)) : false)
  const navigate = useNavigate()

  const fetchPost = () => {
    if (!id) return
    api.getForumPost(parseInt(id)).then(setPost).catch(() => toast.error('帖子不存在')).finally(() => setLoading(false))
  }

  useEffect(() => { fetchPost() }, [id])
  useEffect(() => { if (id) setLiked(getLikedPosts().includes(parseInt(id))) }, [id])

  const handleReply = async () => {
    if (!replyContent.trim() || !id) return
    const author = replyAuthor.trim() || '匿名'
    localStorage.setItem('forum_author', author)
    setSubmitting(true)
    try {
      await api.createForumReply(parseInt(id), replyContent.trim(), author)
      setReplyContent('')
      toast.success('回复成功')
      fetchPost()
    } catch { toast.error('回复失败') }
    finally { setSubmitting(false) }
  }

  const handleDeletePost = async () => {
    if (!id) return
    try {
      await api.deleteForumPost(parseInt(id))
      toast.success('已删除')
      navigate('/forum')
    } catch (e: any) { toast.error(e.message || '删除失败') }
    finally { setDeleteTarget(null) }
  }

  const handleDeleteReply = async () => {
    if (!deleteTarget || deleteTarget === 'post') return
    try {
      await api.deleteForumReply(deleteTarget.replyId)
      toast.success('已删除')
      fetchPost()
    } catch (e: any) { toast.error(e.message || '删除失败') }
    finally { setDeleteTarget(null) }
  }

  const handleLike = useCallback(async () => {
    if (!post) return
    const likedPosts = getLikedPosts()
    const isLiked = likedPosts.includes(post.id)

    if (isLiked) {
      // 取消点赞
      setLiked(false)
      setPost({ ...post, likes: Math.max(0, post.likes - 1) })
      localStorage.setItem('forum_liked_posts', JSON.stringify(likedPosts.filter(id => id !== post.id)))
      try { await api.unlikeForumPost(post.id) }
      catch {
        setPost({ ...post, likes: post.likes + 1 })
        setLiked(true)
        localStorage.setItem('forum_liked_posts', JSON.stringify([...likedPosts, post.id]))
        toast.error('取消点赞失败')
      }
    } else {
      // 点赞
      setLiked(true)
      setPost({ ...post, likes: post.likes + 1 })
      localStorage.setItem('forum_liked_posts', JSON.stringify([...likedPosts, post.id]))
      try { await api.likeForumPost(post.id) }
      catch {
        setPost({ ...post, likes: post.likes - 1 })
        setLiked(false)
        localStorage.setItem('forum_liked_posts', JSON.stringify(likedPosts))
        toast.error('点赞失败')
      }
    }
  }, [post])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      handleReply()
    }
  }

  const user = getUser()
  const canDeletePost = user && (user.role === 'admin' || user.username === post?.author)
  const canDeleteReply = (author: string) => user && (user.role === 'admin' || user.username === author)

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-8 py-10">
          <Skeleton className="h-4 w-20 mb-6" />
          <div className="bg-white border border-border rounded-xl p-6 mb-6">
            <Skeleton className="h-5 w-16 mb-3 rounded-full" />
            <Skeleton className="h-7 w-3/4 mb-3" />
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-4 w-2/3 mb-4" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-5 w-24 mb-4" />
          <div className="space-y-3 mb-6">
            <div className="bg-white border border-border rounded-lg p-4"><Skeleton className="h-4 w-full mb-2" /><Skeleton className="h-3 w-32" /></div>
            <div className="bg-white border border-border rounded-lg p-4"><Skeleton className="h-4 w-3/4 mb-2" /><Skeleton className="h-3 w-24" /></div>
          </div>
        </div>
      </div>
    )
  }

  if (!post) return <div className="max-w-3xl mx-auto px-8 py-16 text-center text-stone-gray text-sm">帖子不存在</div>

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-8 py-10">
        <Link to="/forum" className="inline-flex items-center gap-1.5 text-stone-gray hover:text-ink text-sm mb-6 transition-colors">
          <ChevronLeft className="w-4 h-4" />返回论坛
        </Link>

        {/* 主帖 */}
        <div className="bg-white border border-border rounded-xl p-6 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[12px] text-stone-gray bg-muted px-2 py-0.5 rounded-full">{post.category.name}</span>
          </div>
          <h1 className="text-xl font-serif font-semibold text-ink mb-3">{post.title}</h1>
          <div className="text-[15px] leading-relaxed text-ink whitespace-pre-wrap mb-4"
            dangerouslySetInnerHTML={{
              __html: post.content
                .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="max-w-full max-h-96 rounded-lg my-2" />')
                .replace(/📎\s*\[([^\]]*)\]\(([^)]+)\)/g, '<a href="$2" class="inline-flex items-center gap-1 text-bamboo hover:underline text-[12px]">📎 $1</a>')
            }} />
          <div className="flex items-center justify-between text-[12px] text-stone-gray">
            <span>{post.author} · {timeAgo(post.createdAt)}</span>
            <div className="flex items-center gap-3">
              <button onClick={handleLike}
                className="flex items-center gap-1 text-stone-gray hover:text-vermillion transition-colors">
                <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-vermillion text-vermillion animate-pulse' : ''}`} />
                {post.likes > 0 && <span>{post.likes}</span>}
              </button>
              <button onClick={() => {
                const url = window.location.href
                navigator.clipboard.writeText(url).then(() => toast.success('链接已复制')).catch(() => toast.error('复制失败'))
              }} className="flex items-center gap-1 text-stone-gray hover:text-bamboo transition-colors">
                <Share2 className="w-3.5 h-3.5" />
              </button>
              {canDeletePost && (
                <button onClick={() => setDeleteTarget('post')} className="text-stone-gray/50 hover:text-vermillion transition-colors">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 回复列表 */}
        <div className="mb-6">
          <h2 className="flex items-center gap-2 text-base font-medium text-ink mb-4">
            <MessageSquare className="w-4 h-4 text-bamboo" />
            回复 ({post.replies.length})
          </h2>
          {post.replies.length === 0 ? (
            <p className="text-sm text-stone-gray text-center py-8">暂无回复</p>
          ) : (
            <div className="space-y-3">
              {post.replies.map(r => (
                <div key={r.id} className="bg-white border border-border rounded-lg p-4">
                  <div className="text-sm leading-relaxed text-ink whitespace-pre-wrap mb-2">{r.content}</div>
                  <div className="flex items-center justify-between text-[12px] text-stone-gray">
                    <span>{r.author} · {timeAgo(r.createdAt)}</span>
                    {canDeleteReply(r.author) && (
                      <button onClick={() => setDeleteTarget({ replyId: r.id })} className="text-stone-gray/40 hover:text-vermillion transition-colors">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 回复框 */}
        <div className="bg-white border border-border rounded-xl p-5">
          <h3 className="text-sm font-medium text-ink mb-3">发表回复</h3>
          <input
            value={replyAuthor}
            onChange={e => setReplyAuthor(e.target.value)}
            placeholder="你的昵称（选填）"
            className="w-full px-3 py-2 border border-border rounded-lg text-[13px] mb-2 placeholder:text-stone-gray/50 focus:outline-none focus:border-bamboo/50"
          />
          <textarea
            value={replyContent}
            onChange={e => setReplyContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="写下你的想法...（Ctrl+Enter 提交）"
            className="w-full px-3 py-2 border border-border rounded-lg text-sm min-h-[80px] leading-relaxed placeholder:text-stone-gray/50 focus:outline-none focus:border-bamboo/50 resize-none"
          />
          <div className="flex justify-end mt-3">
            <Button size="sm" onClick={handleReply} disabled={!replyContent.trim() || submitting}
              className="bg-bamboo hover:bg-bamboo-deep text-white text-[13px] gap-1.5">
              <Send className="w-3.5 h-3.5" />{submitting ? '发送中' : '回复'}
            </Button>
          </div>
        </div>
      </div>

      {/* 删帖确认弹窗 */}
      <AlertDialog open={deleteTarget === 'post'} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定删除此帖？</AlertDialogTitle>
            <AlertDialogDescription>删除后将无法恢复，所有回复也会一并删除。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeletePost} className="bg-vermillion hover:bg-red-600">删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 删回复确认弹窗 */}
      <AlertDialog open={typeof deleteTarget === 'object' && deleteTarget !== null} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确定删除此回复？</AlertDialogTitle>
            <AlertDialogDescription>删除后将无法恢复。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteReply} className="bg-vermillion hover:bg-red-600">删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
