import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Plus, Upload, X, Trash2, Files, Loader2, CheckCircle2, XCircle, Pencil, Sparkles, Languages, ChevronDown } from 'lucide-react'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { toast } from 'sonner'
import mammoth from 'mammoth'
import ContinueReading from '@/components/ContinueReading'

interface TextItem {
  id: number
  title: string
  source: string | null
  createdAt: string
}

interface BatchFile {
  file: File
  title: string
  content: string
  status: 'pending' | 'uploading' | 'done' | 'error'
  error?: string
}

const CN_NUMBERS: Record<string, number> = {
  '〇': 0, '零': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4,
  '五': 5, '六': 6, '七': 7, '八': 8, '九': 9, '十': 10,
}

function cnToInt(str: string): number {
  let result = 0
  let last = 0
  for (const char of str) {
    const val = CN_NUMBERS[char]
    if (val === undefined) continue
    if (val === 10) {
      if (result === 0) result = 10
      else result *= 10
    } else {
      if (last === 10) result += val
      else result = result * 10 + val
    }
    last = val
  }
  return result
}

function extractNumber(title: string): number | null {
  // 优先匹配「第X」格式（如「第一」「第十二」）
  const chapter = title.match(/第([零〇一二两三四五六七八九十]+)/)
  if (chapter) return cnToInt(chapter[1])
  // 其次匹配末尾的数字（如「卷十二」「3」）
  const tail = title.match(/([零〇一二两三四五六七八九十]+)(?=[^零〇一二两三四五六七八九十]*$)/)
  if (tail) return cnToInt(tail[1])
  const arab = title.match(/(\d+)(?!.*\d)/)
  if (arab) return parseInt(arab[1], 10)
  return null
}

function smartSort(a: TextItem, b: TextItem): number {
  const na = extractNumber(a.title)
  const nb = extractNumber(b.title)
  if (na !== null && nb !== null) return na - nb
  return a.title.localeCompare(b.title, 'zh-CN')
}

const SOURCE_ICONS: Record<string, string> = {
  '史记': '📜',
  '论语': '📖',
  '道德经': '☯️',
  '孙子兵法': '⚔️',
  '诗经': '🎵',
  '楚辞': '🌿',
}

export default function TextListPage() {
  const navigate = useNavigate()
  const [texts, setTexts] = useState<TextItem[]>([])
  const [loading, setLoading] = useState(true)

  const [showDialog, setShowDialog] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newSource, setNewSource] = useState('')
  const [newContent, setNewContent] = useState('')
  const [uploadedFile, setUploadedFile] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [showBatch, setShowBatch] = useState(false)
  const [batchFiles, setBatchFiles] = useState<BatchFile[]>([])
  const [batchSource, setBatchSource] = useState('史记')
  const [batchRunning, setBatchRunning] = useState(false)

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editSource, setEditSource] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [translateAlling, setTranslateAlling] = useState(false)
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set())
  const [openSubGroups, setOpenSubGroups] = useState<Set<string>>(new Set())

  const refreshList = async () => {
    try { const fresh = await api.getTexts(); setTexts(fresh) } catch (e) { console.error(e) }
  }

  useEffect(() => {
    api.getTexts().then(setTexts).catch(console.error).finally(() => setLoading(false))
  }, [])

  const parseFile = async (file: File): Promise<{ title: string; content: string } | null> => {
    if (file.size > 5 * 1024 * 1024) { toast.error(`${file.name} 过大（最大 5MB）`); return null }
    try {
      let content = ''
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (ext === 'txt') content = await file.text()
      else if (ext === 'docx') {
        const ab = await file.arrayBuffer()
        content = (await mammoth.extractRawText({ arrayBuffer: ab })).value
      } else { toast.error(`${file.name} 格式不支持（仅 .txt/.docx）`); return null }
      if (content.trim().length < 10) { toast.error(`${file.name} 内容太少`); return null }
      return { title: file.name.replace(/\.(txt|docx)$/i, ''), content: content.trim() }
    } catch (err) { toast.error(`${file.name} 解析失败：${(err as Error).message}`); return null }
  }

  const handleFile = async (file: File) => {
    const result = await parseFile(file)
    if (!result) return
    setNewContent(result.content)
    setUploadedFile(file.name)
    if (!newTitle) setNewTitle(result.title)
    toast.success(`已加载「${file.name}」，${result.content.length} 字`)
  }

  const handleBatchFiles = async (files: FileList) => {
    const parsed: BatchFile[] = []
    for (const file of Array.from(files)) {
      const result = await parseFile(file)
      if (result) parsed.push({ file, title: result.title, content: result.content, status: 'pending' })
    }
    if (parsed.length > 0) { setBatchFiles(parsed); toast.success(`已加载 ${parsed.length} 个文件`) }
  }

  const runBatch = async () => {
    if (batchFiles.length === 0) return
    setBatchRunning(true)
    let success = 0
    const updated = [...batchFiles]
    for (let i = 0; i < updated.length; i++) {
      updated[i] = { ...updated[i], status: 'uploading' }; setBatchFiles([...updated])
      try {
        await api.createText({ title: updated[i].title, source: batchSource.trim() || undefined, content: updated[i].content })
        updated[i] = { ...updated[i], status: 'done' }; success++
      } catch (err) { updated[i] = { ...updated[i], status: 'error', error: (err as Error).message } }
      setBatchFiles([...updated])
    }
    setBatchRunning(false); await refreshList()
    toast.success(`批量完成：${success}/${updated.length} 篇成功`)
  }

  const handleDelete = async (id: number, title: string) => {
    if (!confirm(`确定要删除「${title}」吗？此操作不可恢复。`)) return
    try { await api.deleteText(id); await refreshList(); toast.success(`「${title}」已删除`) }
    catch (err) { toast.error('删除失败：' + (err as Error).message); await refreshList() }
  }

  const startEdit = (t: TextItem) => { setEditingId(t.id); setEditTitle(t.title); setEditSource(t.source || '') }

  const handleAnalyzeAll = async () => {
    setAnalyzing(true)
    try {
      const results = await api.analyzeAll()
      toast.success(`分析完成：${results.length} 部典籍`)
      await refreshList()
    } catch (err) {
      toast.error('批量分析失败：' + (err as Error).message)
    } finally { setAnalyzing(false) }
  }

  const handleTranslateAll = async () => {
    setTranslateAlling(true)
    try {
      const results = await api.translateAll()
      const done = results.filter((r: any) => r.chars > 0).length
      const cached = results.filter((r: any) => r.cached).length
      toast.success(`翻译完成：新翻译 ${done} 部，已有缓存 ${cached} 部`)
    } catch (err) {
      toast.error('批量翻译失败：' + (err as Error).message)
    } finally { setTranslateAlling(false) }
  }

  const handleEditSave = async () => {
    if (!editingId) return
    if (!editTitle.trim()) { toast.error('标题不能为空'); return }
    setEditSaving(true)
    try { await api.updateText(editingId, { title: editTitle.trim(), source: editSource.trim() }); await refreshList(); toast.success('已更新'); setEditingId(null) }
    catch (err) { toast.error('保存失败：' + (err as Error).message) }
    finally { setEditSaving(false) }
  }

  const handleSubmit = async () => {
    if (!newTitle.trim()) { toast.error('请输入标题'); return }
    if (!newContent.trim()) { toast.error('请输入或上传内容'); return }
    setSubmitting(true)
    try {
      const text = await api.createText({ title: newTitle.trim(), source: newSource.trim() || undefined, content: newContent.trim() })
      toast.success(`「${text.title}」已创建`); setShowDialog(false)
      setNewTitle(''); setNewSource(''); setNewContent(''); setUploadedFile(null)
      // 后台自动翻译
      api.translate(newContent.trim()).then((res: any) => {
        api.saveTranslation(text.id, res.result || res).catch(() => {})
      }).catch(() => {})
      navigate(`/texts/${text.id}`)
    } catch (err) { toast.error('创建失败：' + (err as Error).message) }
    finally { setSubmitting(false) }
  }

  interface SubGroup { label: string; icon: string; items: TextItem[] }
  interface TopGroup { label: string; icon: string; items: TextItem[]; subGroups?: SubGroup[] }

  const groups = useMemo((): TopGroup[] => {
    const shijiTexts: TextItem[] = []
    const otherMap = new Map<string, TextItem[]>()

    for (const t of texts) {
      if (t.source === '史记' || t.source?.startsWith('史记·')) {
        shijiTexts.push(t)
      } else {
        const key = t.source || '未分类'
        if (!otherMap.has(key)) otherMap.set(key, [])
        otherMap.get(key)!.push(t)
      }
    }

    const shijiSubs: SubGroup[] = [
      { label: '本纪', icon: '👑', items: shijiTexts.filter(t => t.source === '史记').sort(smartSort) },
      { label: '表', icon: '📊', items: shijiTexts.filter(t => t.source === '史记·表').sort(smartSort) },
      { label: '书', icon: '📋', items: shijiTexts.filter(t => t.source === '史记·八书').sort(smartSort) },
      { label: '世家', icon: '🏛️', items: shijiTexts.filter(t => t.source === '史记·世家').sort(smartSort) },
      { label: '列传', icon: '👤', items: shijiTexts.filter(t => t.source === '史记·列传').sort(smartSort) },
    ].filter(g => g.items.length > 0)

    const result: TopGroup[] = []
    if (shijiTexts.length > 0) {
      result.push({ label: '史记', icon: '📜', items: shijiTexts, subGroups: shijiSubs })
    }
    for (const [source, items] of otherMap) {
      items.sort(smartSort)
      result.push({ label: source, icon: SOURCE_ICONS[source] || '📄', items })
    }
    return result
  }, [texts])

  if (loading) return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-white">
        <div className="max-w-5xl mx-auto px-8 py-16 text-center">
          <Skeleton className="w-24 h-3 mx-auto mb-4" />
          <Skeleton className="w-48 h-9 mx-auto mb-3" />
          <Skeleton className="w-64 h-4 mx-auto" />
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-5 border border-border rounded-lg">
              <Skeleton className="w-16 h-3 mb-3" />
              <Skeleton className="w-full h-5" />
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
          <p className="text-xs tracking-[0.3em] text-stone-gray uppercase mb-4">Classical Chinese Literature</p>
          <h1 className="text-4xl font-serif text-ink mb-3 tracking-wide">典籍重光</h1>
          <p className="text-stone-gray text-sm mb-8">让每一部古籍都能被读懂</p>
          <div className="flex items-center justify-center gap-3">
            <Button className="bg-bamboo hover:bg-bamboo-deep text-white text-sm px-5 gap-2 rounded-full" onClick={() => setShowDialog(true)}>
              <Plus className="w-4 h-4" />新增典籍
            </Button>
            <Button variant="outline" className="border-border text-stone-gray hover:text-ink text-sm px-5 gap-2 rounded-full" onClick={() => setShowBatch(true)}>
              <Files className="w-4 h-4" />批量上传
            </Button>
            <Button variant="outline" className="border-bamboo/30 text-bamboo-deep hover:bg-bamboo-light/50 text-sm px-5 gap-2 rounded-full" onClick={handleAnalyzeAll} disabled={analyzing}>
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {analyzing ? '分析中' : '一键分析'}
            </Button>
            <Button variant="outline" className="border-bamboo/30 text-bamboo-deep hover:bg-bamboo-light/50 text-sm px-5 gap-2 rounded-full" onClick={handleTranslateAll} disabled={translateAlling}>
              {translateAlling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Languages className="w-4 h-4" />}
              {translateAlling ? '翻译中' : '翻译全部'}
            </Button>
          </div>
        </div>
      </div>

      {/* 继续阅读 */}
      <div className="max-w-5xl mx-auto px-8 pt-8">
        <ContinueReading />
      </div>

      {/* 典籍列表 */}
      <div className="max-w-5xl mx-auto px-8 pb-12">
        {texts.length === 0 ? (
          <p className="text-center text-stone-gray text-sm py-16">暂无典籍数据</p>
        ) : (
          <div className="space-y-3">
            {groups.map((group) => {
              const isOpen = openGroups.has(group.label)
              const hasSubs = group.subGroups && group.subGroups.length > 0

              return (
                <Collapsible
                  key={group.label}
                  open={isOpen}
                  onOpenChange={(v) => {
                    setOpenGroups(prev => {
                      const next = new Set(prev)
                      if (v) next.add(group.label); else next.delete(group.label)
                      return next
                    })
                  }}
                >
                  <CollapsibleTrigger className="w-full group">
                    <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-border bg-white hover:border-bamboo/30 hover:bg-bamboo-light/10 transition-colors">
                      <ChevronDown className={`w-4 h-4 text-stone-gray transition-transform duration-200 ${isOpen ? 'rotate-0' : '-rotate-90'}`} />
                      <span className="text-lg">{group.icon}</span>
                      <h2 className="text-[14px] font-serif font-semibold text-ink">{group.label}</h2>
                      <span className="text-[11px] text-stone-gray bg-muted px-2 py-0.5 rounded-full">{group.items.length} 篇</span>
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-2 pb-1">
                    {hasSubs ? (
                      // 二级分组（如史记→本纪/书/世家/列传）
                      <div className="space-y-2 ml-2 pl-4 border-l-2 border-bamboo/20">
                        {group.subGroups!.map((sub) => {
                          const subKey = `${group.label}/${sub.label}`
                          const subOpen = openSubGroups.has(subKey)
                          return (
                            <Collapsible
                              key={subKey}
                              open={subOpen}
                              onOpenChange={(v) => {
                                setOpenSubGroups(prev => {
                                  const next = new Set(prev)
                                  if (v) next.add(subKey); else next.delete(subKey)
                                  return next
                                })
                              }}
                            >
                              <CollapsibleTrigger className="w-full group/sub">
                                <div className="flex items-center gap-2 px-3 py-2 rounded-md hover:bg-bamboo-light/30 transition-colors">
                                  <ChevronDown className={`w-3.5 h-3.5 text-stone-gray transition-transform duration-200 ${subOpen ? 'rotate-0' : '-rotate-90'}`} />
                                  <span className="text-base">{sub.icon}</span>
                                  <span className="text-[13px] font-medium text-ink">{sub.label}</span>
                                  <span className="text-[10px] text-stone-gray">{sub.items.length} 篇</span>
                                </div>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="pt-2 pb-1">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pl-6">
                                  {sub.items.map((t) => (
                                    <div key={t.id} className="relative group/item">
                                      <Link to={`/texts/${t.id}`}>
                                        <Card className="border-border hover:border-bamboo/30 hover:bg-bamboo-light/50 transition-all duration-200 cursor-pointer">
                                          <CardContent className="p-4">
                                            <h3 className="font-serif text-ink font-medium text-[13px] leading-snug">{t.title}</h3>
                                          </CardContent>
                                        </Card>
                                      </Link>
                                      <div className="absolute top-2 right-2 opacity-0 group-hover/item:opacity-100 transition-opacity flex gap-0.5">
                                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-stone-gray hover:text-bamboo hover:bg-bamboo-light rounded-full"
                                          onClick={(e) => { e.preventDefault(); startEdit(t) }}>
                                          <Pencil className="w-3.5 h-3.5" />
                                        </Button>
                                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-stone-gray hover:text-vermillion hover:bg-red-50 rounded-full"
                                          onClick={(e) => { e.preventDefault(); handleDelete(t.id, t.title) }}>
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </Button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </CollapsibleContent>
                            </Collapsible>
                          )
                        })}
                      </div>
                    ) : (
                      // 无二级分组，直接列典籍
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {group.items.map((t) => (
                          <div key={t.id} className="relative group/item">
                            <Link to={`/texts/${t.id}`}>
                              <Card className="border-border hover:border-bamboo/30 hover:bg-bamboo-light/50 transition-all duration-200 cursor-pointer">
                                <CardContent className="p-4">
                                  <h3 className="font-serif text-ink font-medium text-[13px] leading-snug">{t.title}</h3>
                                </CardContent>
                              </Card>
                            </Link>
                            <div className="absolute top-2 right-2 opacity-0 group-hover/item:opacity-100 transition-opacity flex gap-0.5">
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-stone-gray hover:text-bamboo hover:bg-bamboo-light rounded-full"
                                onClick={(e) => { e.preventDefault(); startEdit(t) }}>
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-stone-gray hover:text-vermillion hover:bg-red-50 rounded-full"
                                onClick={(e) => { e.preventDefault(); handleDelete(t.id, t.title) }}>
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              )
            })}
          </div>
        )}
      </div>

      {/* 单篇新增对话框 */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-serif">新增典籍</DialogTitle>
            <DialogDescription className="text-xs">粘贴古文内容或上传 .txt / .docx 文件</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">标题 *</Label>
              <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="如：五帝本纪" className="text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">出处</Label>
              <Input value={newSource} onChange={(e) => setNewSource(e.target.value)} placeholder="如：史记（可选）" className="text-xs" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs">内容 *</Label>
                <div className="flex items-center gap-2">
                  {uploadedFile && (
                    <span className="text-[10px] text-stone-gray flex items-center gap-1">
                      {uploadedFile}
                      <button onClick={() => { setUploadedFile(null); setNewContent('') }} className="hover:text-vermillion"><X className="w-3 h-3" /></button>
                    </span>
                  )}
                  <label className="inline-flex items-center gap-1 h-6 px-2 text-[10px] border rounded-md cursor-pointer hover:bg-accent">
                    <Upload className="w-3 h-3" />上传文件
                    <input type="file" accept=".txt,.docx" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = '' }} />
                  </label>
                </div>
              </div>
              <Textarea value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="在此粘贴古文内容..." className="text-xs min-h-[200px] font-serif" />
              {newContent && <p className="text-[10px] text-stone-gray text-right">{newContent.length} 字</p>}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowDialog(false)} className="text-xs">取消</Button>
            <Button size="sm" onClick={handleSubmit} disabled={submitting} className="text-xs bg-bamboo hover:bg-bamboo-deep">{submitting ? '创建中...' : '创建'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 批量上传对话框 */}
      <Dialog open={showBatch} onOpenChange={(v) => { if (!batchRunning) { setShowBatch(v); if (!v) setBatchFiles([]) } }}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-serif">批量上传典籍</DialogTitle>
            <DialogDescription className="text-xs">选择多个 .txt / .docx 文件，文件名作为标题，统一出处</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">统一出处（可选）</Label>
              <Input value={batchSource} onChange={(e) => setBatchSource(e.target.value)} placeholder="如：史记" className="text-xs" />
            </div>
            <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent/50 transition-colors">
              <Upload className="w-6 h-6 text-stone-gray" />
              <span className="text-xs text-stone-gray">点击选择文件（可多选）</span>
              <input type="file" accept=".txt,.docx" multiple className="sr-only"
                onChange={(e) => { if (e.target.files) handleBatchFiles(e.target.files); e.target.value = '' }} />
            </label>
            {batchFiles.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">待上传（{batchFiles.length} 篇）</Label>
                  {!batchRunning && <button className="text-[10px] text-vermillion hover:underline" onClick={() => setBatchFiles([])}>清空</button>}
                </div>
                <div className="max-h-[200px] overflow-y-auto space-y-1 border rounded-md p-2">
                  {batchFiles.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs py-0.5">
                      {f.status === 'pending' && <span className="w-4 h-4 rounded-full border border-border flex-shrink-0" />}
                      {f.status === 'uploading' && <Loader2 className="w-4 h-4 animate-spin text-bamboo flex-shrink-0" />}
                      {f.status === 'done' && <CheckCircle2 className="w-4 h-4 text-bamboo flex-shrink-0" />}
                      {f.status === 'error' && <XCircle className="w-4 h-4 text-vermillion flex-shrink-0" />}
                      <span className="flex-1 truncate">{f.title}</span>
                      <span className="text-[10px] text-stone-gray">{f.content.length}字</span>
                      {f.error && <span className="text-[10px] text-vermillion truncate max-w-[120px]">{f.error}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => { if (!batchRunning) { setShowBatch(false); setBatchFiles([]) } }} className="text-xs" disabled={batchRunning}>
              {batchRunning ? '上传中...' : '关闭'}
            </Button>
            <Button size="sm" onClick={runBatch} disabled={batchFiles.length === 0 || batchRunning} className="text-xs bg-bamboo hover:bg-bamboo-deep gap-1">
              {batchRunning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
              开始上传（{batchFiles.length} 篇）
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 编辑对话框 */}
      <Dialog open={editingId !== null} onOpenChange={(v) => { if (!v) setEditingId(null) }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-lg font-serif">编辑典籍</DialogTitle>
            <DialogDescription className="text-xs">修改标题和出处</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5"><Label className="text-xs">标题</Label><Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="text-xs" /></div>
            <div className="space-y-1.5"><Label className="text-xs">出处</Label><Input value={editSource} onChange={(e) => setEditSource(e.target.value)} placeholder="如：史记" className="text-xs" /></div>
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="text-xs">取消</Button>
            <Button size="sm" onClick={handleEditSave} disabled={editSaving} className="text-xs bg-bamboo hover:bg-bamboo-deep">{editSaving ? '保存中...' : '保存'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
