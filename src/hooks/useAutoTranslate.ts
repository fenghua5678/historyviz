import { useState, useRef, useEffect } from 'react'
import { api } from '@/lib/api'
import { toast } from 'sonner'

export function useAutoTranslate(text: string, textId: number) {
  const [translation, setTranslation] = useState('')
  const [translating, setTranslating] = useState(false)
  const [annotating, setAnnotating] = useState(false)
  const transAbortRef = useRef<AbortController | null>(null)
  const autoStartedRef = useRef(false)

  useEffect(() => {
    setTranslation('')
    autoStartedRef.current = false
    // 检查缓存
    api.getCachedTranslation(textId).then((cached: { content: string } | null) => {
      if (cached?.content) {
        setTranslation(cached.content)
        autoStartedRef.current = true
      }
    }).catch(() => {})
  }, [textId])

  // 自动翻译
  useEffect(() => {
    if (!text || autoStartedRef.current) return
    autoStartedRef.current = true
    handleTranslate()
  }, [text])

  // 翻译完成后自动注释
  useEffect(() => {
    if (!translating && translation && !annotating) {
      handleAnnotate()
    }
  }, [translating])

  // 注释完成后存缓存
  useEffect(() => {
    if (!annotating && translation) {
      api.saveTranslation(textId, translation).catch(() => {})
    }
  }, [annotating])

  useEffect(() => { return () => transAbortRef.current?.abort() }, [])

  async function handleTranslate() {
    transAbortRef.current?.abort()
    const controller = new AbortController()
    transAbortRef.current = controller
    setTranslating(true)
    setTranslation('')
    try {
      const paragraphs = text.split(/\n{2,}/).filter(p => p.trim())
      const chunks: string[] = []
      let current = ''
      for (const p of paragraphs) {
        if ((current + p).length > 1000 && current) { chunks.push(current.trim()); current = p }
        else { current = current ? current + '\n\n' + p : p }
      }
      if (current.trim()) chunks.push(current.trim())

      const results: string[] = new Array(chunks.length).fill('')
      const updateDisplay = () => setTranslation(results.join('\n\n'))
      const PARALLEL = 5
      for (let i = 0; i < chunks.length; i += PARALLEL) {
        const batch = chunks.slice(i, i + PARALLEL).map(async (chunk, bi) => {
          const idx = i + bi
          try { const res = await api.translate(chunk); results[idx] = (res.result || res).trim() }
          catch { results[idx] = '' }
          updateDisplay()
        })
        await Promise.all(batch)
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      toast.error('翻译失败：' + (err as Error).message)
    } finally { setTranslating(false) }
  }

  async function handleAnnotate() {
    setAnnotating(true)
    try {
      const res = await api.annotate(text)
      const result = (res.result || '').trim()
      if (result) {
        setTranslation(prev => prev.split('---\n字词注释')[0].trim() + '\n\n---\n字词注释：\n' + result)
      }
    } catch (err) { toast.error('注释失败：' + (err as Error).message) }
    finally { setAnnotating(false) }
  }

  return { translation, translating, annotating, handleTranslate, handleAnnotate }
}
