import { useState, useRef, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import { Send, Loader2, BookOpen, GripHorizontal, Paperclip, X, FileText, Image } from 'lucide-react'
import { api, API_BASE } from '@/lib/api'
import mammoth from 'mammoth'
import { toast } from 'sonner'

const MIN_W = 320; const MAX_W = 700
const MIN_H = 320; const MAX_H = 800
const DEFAULT_W = 380; const DEFAULT_H = 520

function loadSize(): { w: number; h: number } {
  try {
    const raw = localStorage.getItem('historyviz_chat_size')
    if (raw) return JSON.parse(raw)
  } catch {}
  return { w: DEFAULT_W, h: DEFAULT_H }
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  file?: { name: string; type: 'text' | 'image'; content: string }
}

interface TextContext {
  textTitle: string
  textContent: string
  textId: number
}

const STORAGE_KEY = 'historyviz_chat_history'
const MAX_MESSAGES = 50

function loadHistory(): Message[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function saveHistory(messages: Message[]) {
  const toSave = messages.slice(-MAX_MESSAGES).map(m => ({
    ...m,
    file: m.file ? { name: m.file.name, type: m.file.type, content: '' } : undefined,
  }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
}

export default function ChatPanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>(loadHistory)
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [streamContent, setStreamContent] = useState('')
  const [context, setContext] = useState<TextContext | null>(null)
  const [loadingContext, setLoadingContext] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const location = useLocation()

  // 文件上传
  const [uploadedFile, setUploadedFile] = useState<{ name: string; type: 'text' | 'image'; content: string; preview?: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const ext = file.name.split('.').pop()?.toLowerCase()

    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext || '')) {
      // 图片：转 base64
      const reader = new FileReader()
      reader.onload = () => {
        setUploadedFile({ name: file.name, type: 'image', content: reader.result as string, preview: reader.result as string })
      }
      reader.readAsDataURL(file)
    } else if (['txt', 'docx'].includes(ext || '')) {
      // 文档：提取文本
      try {
        let text = ''
        if (ext === 'docx') {
          const ab = await file.arrayBuffer()
          text = (await mammoth.extractRawText({ arrayBuffer: ab })).value
        } else {
          text = await file.text()
        }
        text = text.slice(0, 5000)
        setUploadedFile({ name: file.name, type: 'text', content: text, preview: text.slice(0, 200) + (text.length > 200 ? '...' : '') })
      } catch { toast.error?.('文件解析失败') || alert('文件解析失败') }
    } else {
      toast.error?.('不支持的文件类型') || alert('仅支持 txt/docx/图片')
    }
    e.target.value = ''
  }, [])

  const clearUpload = () => setUploadedFile(null)

  // 自由缩放
  const initSize = loadSize()
  const [panelW, setPanelW] = useState(initSize.w)
  const [panelH, setPanelH] = useState(initSize.h)
  const resizing = useRef(false)

  const onResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    resizing.current = true
  }, [])

  useEffect(() => {
    const mm = (e: MouseEvent) => {
      if (!resizing.current) return
      const newW = Math.min(MAX_W, Math.max(MIN_W, window.innerWidth - e.clientX - 16))
      const newH = Math.min(MAX_H, Math.max(MIN_H, window.innerHeight - e.clientY - 80))
      setPanelW(newW)
      setPanelH(newH)
    }
    const mu = () => {
      if (resizing.current) {
        resizing.current = false
        setPanelW(w => { localStorage.setItem('historyviz_chat_size', JSON.stringify({ w, h: panelH })); return w })
      }
    }
    window.addEventListener('mousemove', mm)
    window.addEventListener('mouseup', mu)
    return () => { window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu) }
  }, [panelH])

  // 检测当前页面是否为典籍详情页，加载上下文
  useEffect(() => {
    const match = location.pathname.match(/^\/texts\/(\d+)$/)
    if (!match) {
      setContext(null)
      return
    }
    const textId = parseInt(match[1], 10)
    if (isNaN(textId)) return

    setLoadingContext(true)
    api.getText(textId)
      .then((data: any) => {
        setContext({
          textTitle: data.title,
          textContent: data.content,
          textId: textId,
        })
      })
      .catch(() => setContext(null))
      .finally(() => setLoadingContext(false))
  }, [location.pathname])

  // 自动滚动到底部
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight
    }
  }, [messages, streamContent])

  // 聚焦输入框
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const sendMessage = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed || streaming) return

    const fileData = uploadedFile
    setUploadedFile(null)

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmed,
      timestamp: Date.now(),
      ...(fileData ? { file: { name: fileData.name, type: fileData.type, content: fileData.content } } : {}),
    } as Message

    const updated = [...messages, userMsg]
    setMessages(updated)
    saveHistory(updated)
    setInput('')
    setStreaming(true)
    setStreamContent('')

    try {
      const res = await fetch(`${API_BASE}/api/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updated.map(m => ({
            role: m.role,
            content: m.content,
            ...(m.file ? { file: m.file } : {}),
          })),
          context: context || undefined,
        }),
      })

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: '请求失败' }))
        throw new Error(err.error || `HTTP ${res.status}`)
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response body')

      let fullContent = ''
      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value, { stream: true })
        const lines = text.split('\n')
        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || !trimmed.startsWith('data:')) continue
          const data = trimmed.slice(5).trim()
          try {
            const parsed = JSON.parse(data)
            if (parsed.content) {
              fullContent += parsed.content
              setStreamContent(fullContent)
            }
          } catch { /* skip */ }
        }
      }

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: fullContent,
        timestamp: Date.now(),
      }
      const final = [...updated, assistantMsg]
      setMessages(final)
      saveHistory(final)
      setStreamContent('')
    } catch (err) {
      const errMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `抱歉，出错了：${(err as Error).message}`,
        timestamp: Date.now(),
      }
      const final = [...updated, errMsg]
      setMessages(final)
      saveHistory(final)
      setStreamContent('')
    } finally {
      setStreaming(false)
    }
  }, [input, messages, streaming, context])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearHistory = () => {
    setMessages([])
    localStorage.removeItem(STORAGE_KEY)
  }

  return (
    <div
      className="fixed bottom-20 right-6 z-50 bg-white border border-border rounded-xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300"
      style={{ width: panelW, height: panelH }}
    >
      {/* 缩放手柄：左上角 */}
      <div
        className="absolute top-0 left-0 w-4 h-4 cursor-nw-resize flex items-center justify-center group/resize z-10"
        onMouseDown={onResizeStart}
      >
        <GripHorizontal className="w-3 h-3 text-stone-gray/30 group-hover/resize:text-stone-gray/60 transition-colors -rotate-45" />
      </div>
      {/* 头部 */}
      <div className="shrink-0 px-4 py-3 border-b border-border bg-gradient-to-r from-bamboo-light/50 to-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[13px] font-medium text-ink flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-bamboo" />
              AI 古籍助手
            </h3>
            {loadingContext && (
              <p className="text-[10px] text-stone-gray mt-0.5">
                <Loader2 className="w-2.5 h-2.5 inline animate-spin mr-1" />加载上下文...
              </p>
            )}
            {context && !loadingContext && (
              <p className="text-[10px] text-bamboo-deep mt-0.5 flex items-center gap-1">
                <BookOpen className="w-2.5 h-2.5" />
                当前阅读：《{context.textTitle.slice(0, 15)}{context.textTitle.length > 15 ? '…' : ''}》
              </p>
            )}
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                onClick={clearHistory}
                className="text-[10px] text-stone-gray hover:text-vermillion transition-colors px-2"
              >
                清空
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 消息列表 */}
      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <p className="text-[13px] text-stone-gray mb-1">有什么想了解的？</p>
            <p className="text-[11px] text-stone-gray/70">
              {context
                ? '你可以就当前典籍提问，我会结合原文回答'
                : '打开典籍后对话，我会自动感知阅读上下文'
              }
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-[13px] leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-bamboo text-white rounded-br-md'
                  : 'bg-muted text-ink rounded-bl-md'
              }`}
            >
              {msg.file?.type === 'image' && (
                <img src={msg.file.content} alt={msg.file.name}
                  className="max-w-full max-h-48 rounded-lg mb-2" />
              )}
              {msg.file?.type === 'text' && (
                <div className="mb-2 px-2 py-1 rounded bg-white/20 text-[11px]">
                  <FileText className="w-3 h-3 inline mr-1 opacity-70" />
                  {msg.file.name}（{msg.file.content.length} 字）
                </div>
              )}
              {msg.content}
            </div>
          </div>
        ))}

        {/* 流式输出中的消息 */}
        {streaming && streamContent && (
          <div className="flex justify-start">
            <div className="max-w-[85%] px-3.5 py-2.5 rounded-xl rounded-bl-md bg-muted text-ink text-[13px] leading-relaxed">
              {streamContent}
              <span className="inline-block w-1.5 h-4 bg-bamboo/60 ml-0.5 animate-pulse align-middle" />
            </div>
          </div>
        )}

        {streaming && !streamContent && (
          <div className="flex justify-start">
            <div className="px-3.5 py-2.5 rounded-xl rounded-bl-md bg-muted">
              <Loader2 className="w-4 h-4 animate-spin text-stone-gray" />
            </div>
          </div>
        )}
      </div>

      {/* 文件预览 */}
      {uploadedFile && (
        <div className="shrink-0 px-3 py-2 border-t border-border bg-amber-50/50">
          <div className="flex items-center gap-2 text-[12px]">
            {uploadedFile.type === 'image'
              ? <Image className="w-3.5 h-3.5 text-amber-600" />
              : <FileText className="w-3.5 h-3.5 text-blue-600" />
            }
            <span className="text-ink truncate flex-1">{uploadedFile.name}</span>
            <span className="text-stone-gray">
              {uploadedFile.type === 'image' ? '图片' : `${uploadedFile.content.length} 字`}
            </span>
            <button onClick={clearUpload} className="text-stone-gray hover:text-vermillion">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {uploadedFile.preview && uploadedFile.type === 'image' && (
            <img src={uploadedFile.preview} alt="预览" className="mt-1.5 max-h-20 rounded" />
          )}
        </div>
      )}

      {/* 输入区 */}
      <div className="shrink-0 px-3 py-3 border-t border-border bg-warm-paper">
        <div className="flex items-end gap-2">
          <label className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg border border-border text-stone-gray hover:text-bamboo hover:border-bamboo/50 cursor-pointer transition-colors">
            <Paperclip className="w-4 h-4" />
            <input ref={fileInputRef} type="file" accept=".txt,.docx,.png,.jpg,.jpeg,.gif,.webp" className="sr-only"
              onChange={handleFileUpload} />
          </label>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={context ? '针对当前典籍提问...' : '输入问题，可上传图片/文档...'}
            className="flex-1 resize-none bg-white border border-border rounded-lg px-3 py-2 text-[13px] leading-relaxed placeholder:text-stone-gray/50 focus:outline-none focus:border-bamboo/50 transition-colors"
            rows={1}
            style={{ maxHeight: '80px' }}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || streaming}
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-lg bg-bamboo text-white hover:bg-bamboo-deep disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </div>
  )
}
