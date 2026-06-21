import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, API_BASE } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { ChevronLeft, Send, Paperclip, X, Image, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

interface Category { id: number; name: string; icon: string }
interface Uploaded { name: string; url: string; type: 'image' | 'file' }

export default function ForumNewPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [categoryId, setCategoryId] = useState(1)
  const [author, setAuthor] = useState(() => localStorage.getItem('forum_author') || '')
  const [submitting, setSubmitting] = useState(false)
  const [attachments, setAttachments] = useState<Uploaded[]>([])
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState<{ title?: string; content?: string }>({})
  const fileRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => { api.getForumCategories().then(setCategories).catch(() => {}) }, [])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) { toast.error('文件最大 10MB'); return }
    setUploading(true)
    try {
      const reader = new FileReader()
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1]
        const res = await fetch(`${API_BASE}/api/forum/upload`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: file.name, data: base64 }),
        })
        if (!res.ok) throw new Error('上传失败')
        const data = await res.json()
        const isImage = /\.(png|jpg|jpeg|gif|webp)$/i.test(file.name)
        const att: Uploaded = { name: file.name, url: data.url, type: isImage ? 'image' : 'file' }
        setAttachments(prev => [...prev, att])
        if (isImage) {
          setContent(prev => prev + `\n![${file.name}](${att.url})`)
        } else {
          setContent(prev => prev + `\n📎 [${file.name}](${att.url})`)
        }
        toast.success('上传成功')
        setUploading(false)
      }
      reader.readAsDataURL(file)
    } catch { toast.error('上传失败'); setUploading(false) }
    e.target.value = ''
  }

  const validate = () => {
    const errs: { title?: string; content?: string } = {}
    if (!title.trim()) errs.title = '请输入帖子标题'
    if (!content.trim()) errs.content = '请输入帖子内容'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    const name = author.trim() || '匿名'
    localStorage.setItem('forum_author', name)
    setSubmitting(true)
    try {
      const post = await api.createForumPost({ title: title.trim(), content: content.trim(), author: name, categoryId }) as any
      toast.success('发帖成功')
      navigate(`/forum/post/${post.id}`)
    } catch { toast.error('发帖失败') }
    finally { setSubmitting(false) }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
  }

  const removeAttach = (i: number) => setAttachments(prev => prev.filter((_, idx) => idx !== i))

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-8 py-10">
        <Link to="/forum" className="inline-flex items-center gap-1.5 text-stone-gray hover:text-ink text-sm mb-6 transition-colors">
          <ChevronLeft className="w-4 h-4" />返回论坛
        </Link>

        <h1 className="text-xl font-serif font-semibold text-ink mb-6">发表新帖</h1>

        <div className="bg-white border border-border rounded-xl p-6 space-y-4">
          <div>
            <input value={author} onChange={e => setAuthor(e.target.value)}
              placeholder="你的昵称（选填）"
              className="w-full px-3 py-2 border border-border rounded-lg text-[13px] placeholder:text-stone-gray/50 focus:outline-none focus:border-bamboo/50" />
          </div>

          <div>
            <select value={categoryId} onChange={e => setCategoryId(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white focus:outline-none focus:border-bamboo/50">
              {categories.map(c => (<option key={c.id} value={c.id}>{c.icon} {c.name}</option>))}
            </select>
          </div>

          <div>
            <input value={title} onChange={e => { setTitle(e.target.value); if (errors.title) setErrors(e => ({ ...e, title: undefined })) }}
              placeholder="帖子标题"
              className={`w-full px-3 py-2 border rounded-lg text-sm placeholder:text-stone-gray/50 focus:outline-none focus:border-bamboo/50 ${errors.title ? 'border-vermillion' : 'border-border'}`} />
            {errors.title && <p className="text-[12px] text-vermillion mt-1">{errors.title}</p>}
          </div>

          <div>
            <textarea value={content} onChange={e => { setContent(e.target.value); if (errors.content) setErrors(e => ({ ...e, content: undefined })) }}
              onKeyDown={handleKeyDown}
              placeholder="帖子内容...（Ctrl+Enter 发布）&#10;&#10;支持 Markdown：![图片](url) 插入图片，📎 [文件](url) 插入附件"
              className={`w-full px-3 py-2 border rounded-lg text-sm min-h-[200px] leading-relaxed placeholder:text-stone-gray/50 focus:outline-none focus:border-bamboo/50 resize-none ${errors.content ? 'border-vermillion' : 'border-border'}`} />
            {errors.content && <p className="text-[12px] text-vermillion mt-1">{errors.content}</p>}
          </div>

          {/* 附件区 */}
          {attachments.length > 0 && (
            <div className="border border-border rounded-lg p-3 space-y-2">
              <p className="text-[12px] text-stone-gray font-medium">附件</p>
              {attachments.map((att, i) => (
                <div key={i} className="flex items-center gap-2 text-[13px] bg-muted rounded px-2 py-1">
                  {att.type === 'image' ? <Image className="w-3.5 h-3.5 text-amber-600" /> : <FileText className="w-3.5 h-3.5 text-blue-600" />}
                  <span className="flex-1 text-ink truncate">{att.name}</span>
                  <button onClick={() => removeAttach(i)} className="text-stone-gray hover:text-vermillion"><X className="w-3 h-3" /></button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-border rounded-lg text-[13px] text-stone-gray hover:text-bamboo hover:border-bamboo/50 cursor-pointer transition-colors">
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Paperclip className="w-3.5 h-3.5" />}
              {uploading ? '上传中' : '添加文件/图片'}
              <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.txt,.docx"
                className="sr-only" onChange={handleUpload} />
            </label>
            <Button onClick={handleSubmit} disabled={submitting}
              className="bg-bamboo hover:bg-bamboo-deep text-white text-sm gap-1.5">
              <Send className="w-3.5 h-3.5" />{submitting ? '发布中' : '发布'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
