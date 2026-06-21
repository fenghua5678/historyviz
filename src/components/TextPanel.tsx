import { useState, useRef, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Wand2, Sparkles, Settings, Loader2, Upload, X, BookOpen, ArrowRight } from 'lucide-react';
import mammoth from 'mammoth';
import { toast } from 'sonner';
import { translateWithRules } from '@/lib/translator';
import { api } from '@/lib/api';

interface AnalysisProgress {
  phase: 'starting' | 'analyzing' | 'refining' | 'merged' | 'done'
  current: number
  total: number
}

interface Props {
  text: string;
  onTextChange: (text: string) => void;
  onAnalyzeRules: () => void;
  onAnalyzeLLM: (apiKey: string, model: string, mode?: string) => void;
  isAnalyzing: boolean;
  progress?: AnalysisProgress | null;
  peopleCount: number;
  eventsCount: number;
}

export default function TextPanel({
  text,
  onTextChange,
  onAnalyzeRules,
  onAnalyzeLLM,
  isAnalyzing,
  progress,
  peopleCount,
  eventsCount,
}: Props) {
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('llm_api_key') || '');
  const [model, setModel] = useState('gpt-4o-mini');
  const [customModel, setCustomModel] = useState('');
  const [analysisMode, setAnalysisMode] = useState<'single' | 'dual'>('single');
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 划词翻译
  const [showTransPopup, setShowTransPopup] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [translation, setTranslation] = useState('');
  const [transSource, setTransSource] = useState<'rules' | 'ai'>('rules');
  const [isTranslating, setIsTranslating] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSaveKey = () => {
    localStorage.setItem('llm_api_key', apiKey);
    setShowSettings(false);
  };

  const finalModel = model === 'custom' && customModel.trim() ? customModel.trim() : model;

  const handleLLMAnalyze = () => {
    // LLM 分析已移到后端，前端无需 API Key
    onAnalyzeLLM(apiKey, finalModel, analysisMode);
  };

  const handleFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error('文件过大');
      return;
    }
    try {
      let content = '';
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'txt') content = await file.text();
      else if (ext === 'docx') {
        const ab = await file.arrayBuffer();
        const r = await mammoth.extractRawText({ arrayBuffer: ab });
        content = r.value;
      } else { toast.error('仅支持 .txt 和 .docx'); return; }

      if (content.trim().length < 10) { toast.error('内容太少'); return; }
      onTextChange(content);
      setUploadedFile(file.name);
      toast.success(`已加载「${file.name}」，${content.length} 字`);
    } catch (err) {
      toast.error('解析失败：' + (err as Error).message);
    }
  };

  // 划词翻译：先词典 → 自动 AI（通过后端）
  const handleTextSelect = useCallback(async () => {
    const ta = textareaRef.current;
    if (!ta) return;

    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    if (start === end) return;

    const selected = ta.value.substring(start, end).trim();
    if (selected.length < 1 || selected.length > 200) return;

    setSelectedText(selected);
    setShowTransPopup(true);
    setTransSource('rules');
    setIsTranslating(true);

    // 1. 立即显示词典翻译
    const ruleResult = translateWithRules(selected);
    setTranslation(ruleResult);
    setIsTranslating(false);

    // 2. 通过后端调用 AI 翻译
    setIsTranslating(true);
    try {
      const res = await api.translate(selected, apiKey || undefined, undefined, finalModel);
      setTranslation(res.result);
      setTransSource('ai');
    } catch (err) {
      const msg = (err as Error).message || '翻译失败';
      console.error('AI 翻译失败:', msg);
      setTranslation(prev => prev + '\n\n⚠️ AI 翻译失败：' + msg);
    } finally {
      setIsTranslating(false);
    }
  }, [apiKey, finalModel]);

  // 翻译弹窗 Escape 关闭
  useEffect(() => {
    if (!showTransPopup) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowTransPopup(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showTransPopup]);

  const handleLLMTranslate = useCallback(async () => {
    if (!selectedText) return;

    setIsTranslating(true);
    try {
      const res = await api.translate(selectedText, apiKey || undefined, undefined, finalModel);
      setTranslation(res.result);
      setTransSource('ai');
    } catch (err) {
      const msg = (err as Error).message || '翻译失败';
      console.error('AI 翻译失败:', msg);
      toast.error('AI 翻译失败：' + msg);
    } finally {
      setIsTranslating(false);
    }
  }, [selectedText, apiKey, finalModel]);

  return (
    <div className="flex flex-col h-full relative">
      {/* 顶部标题 */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/30 shrink-0">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">原文</span>
          <Badge variant="secondary" className="text-[10px]">{text.length} 字</Badge>
        </div>
        <div className="flex items-center gap-1.5">
          {uploadedFile && (
            <Badge variant="outline" className="text-[10px] gap-1 pr-1">
              {uploadedFile}
              <button onClick={() => { setUploadedFile(null); onTextChange(''); }} className="ml-0.5 hover:text-red-500"><X className="w-3 h-3" /></button>
            </Badge>
          )}
          {peopleCount > 0 && <Badge variant="outline" className="text-[10px]">{peopleCount} 人物</Badge>}
          {eventsCount > 0 && <Badge variant="outline" className="text-[10px]">{eventsCount} 事件</Badge>}
        </div>
      </div>

      {/* 文本区域 */}
      <div className="flex-1 flex flex-col relative overflow-hidden">
        <ScrollArea className="flex-1">
          <Textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => onTextChange(e.target.value)}
            onMouseUp={handleTextSelect}
            onKeyUp={handleTextSelect}
            className="w-full h-full border-0 rounded-none resize-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm leading-relaxed p-4 font-serif"
            placeholder="在此粘贴古文史料，选中任意文字即可翻译..."
            style={{ minHeight: '400px' }}
          />
        </ScrollArea>

        {/* 翻译弹窗 —— 浮动卡片，左右分栏 */}
        {showTransPopup && (
          <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowTransPopup(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-label="划词翻译弹窗"
              className="bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* 弹窗头部 */}
              <div className="flex items-center justify-between px-4 py-2.5 border-b bg-amber-50">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-600" />
                  <span className="text-sm font-medium text-amber-800">划词翻译</span>
                  {isTranslating ? (
                    <Badge variant="secondary" className="text-[9px] gap-1"><Loader2 className="w-2.5 h-2.5 animate-spin" />翻译中</Badge>
                  ) : (
                    <Badge variant="outline" className={`text-[9px] ${transSource === 'ai' ? 'border-purple-300 text-purple-600' : 'border-gray-300 text-gray-500'}`}>
                      {transSource === 'ai' ? 'AI 翻译' : '词典翻译'}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="ghost" className="h-7 text-[11px] gap-1" onClick={handleLLMTranslate} disabled={isTranslating}>
                    {isTranslating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                    AI翻译
                  </Button>
                  <button onClick={() => setShowTransPopup(false)} className="text-gray-400 hover:text-gray-600 p-0.5 rounded hover:bg-gray-100">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 弹窗内容 —— 左右分栏，原生滚动 */}
              <div className="flex divide-x divide-gray-100" style={{ height: '380px' }}>
                {/* 左边：翻译结果 */}
                <div className="flex-1 flex flex-col min-w-0">
                  <div className="px-3 py-1.5 bg-gray-50 border-b text-[10px] font-medium text-gray-500 uppercase tracking-wider shrink-0">
                    翻译
                  </div>
                  <div className="flex-1 overflow-y-auto min-h-0">
                    <div className="p-3 text-[12px] text-gray-700 leading-relaxed whitespace-pre-wrap font-serif">
                      {translation || '翻译中...'}
                    </div>
                  </div>
                </div>

                {/* 中间箭头 */}
                <div className="flex items-center justify-center px-1 bg-gray-50 shrink-0">
                  <ArrowRight className="w-3.5 h-3.5 text-gray-300" />
                </div>

                {/* 右边：选中的原文 */}
                <div className="flex-1 flex flex-col min-w-0">
                  <div className="px-3 py-1.5 bg-amber-50 border-b text-[10px] font-medium text-amber-600 uppercase tracking-wider shrink-0">
                    原文
                  </div>
                  <div className="flex-1 overflow-y-auto min-h-0">
                    <div className="p-3 text-[12px] text-gray-800 leading-relaxed font-serif">
                      {selectedText}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 底部操作栏 */}
      <div className="border-t bg-muted/30 p-3 flex flex-col gap-2 shrink-0">
        {isAnalyzing && progress && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>
              {progress.phase === 'starting' && '准备中...'}
              {progress.phase === 'analyzing' && `分析中：第 ${progress.current}/${progress.total} 段`}
              {progress.phase === 'refining' && '精分析中...'}
              {progress.phase === 'merged' && '合并结果...'}
              {progress.phase === 'done' && '完成'}
            </span>
            {progress.total > 0 && (
              <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all duration-300"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            )}
          </div>
        )}
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" className="flex-1 text-xs gap-1.5" onClick={onAnalyzeRules} disabled={isAnalyzing || text.length < 10}>
            {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            规则分析
          </Button>
          <Button size="sm" className="flex-1 text-xs gap-1.5" onClick={handleLLMAnalyze} disabled={isAnalyzing || text.length < 10}>
            {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            AI分析
          </Button>
          <Button size="sm" variant="outline" className="px-2" onClick={() => fileInputRef.current?.click()} title="上传文件"><Upload className="w-3.5 h-3.5" /></Button>
          <input ref={fileInputRef} type="file" accept=".txt,.docx" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
          <Button size="sm" variant="outline" className="px-2" onClick={() => setShowSettings(true)} title="AI设置"><Settings className="w-3.5 h-3.5" /></Button>
        </div>
        {!apiKey && <p className="text-[10px] text-muted-foreground text-center">点击设置图标可自定义 API Key（翻译功能无需配置）</p>}
      </div>

      {/* 设置对话框 */}
      <Dialog open={showSettings} onOpenChange={setShowSettings}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">AI 设置</DialogTitle>
            <DialogDescription className="text-xs">配置大语言模型 API，支持 OpenAI / DeepSeek / 通义千问</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">API Key</Label>
              <Input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-..." className="text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">模型</Label>
              <Select value={model} onValueChange={(v) => { setModel(v); if (v !== 'custom') setCustomModel(''); }}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
                  <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                  <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                  <SelectItem value="claude-3-5-sonnet">Claude 3.5 Sonnet</SelectItem>
                  <SelectItem value="claude-3-haiku">Claude 3 Haiku</SelectItem>
                  <SelectItem value="deepseek-chat">DeepSeek Chat</SelectItem>
                  <SelectItem value="deepseek-reasoner">DeepSeek Reasoner</SelectItem>
                  <SelectItem value="qwen-turbo">Qwen Turbo</SelectItem>
                  <SelectItem value="qwen-plus">Qwen Plus</SelectItem>
                  <SelectItem value="qwen-max">Qwen Max</SelectItem>
                  <SelectItem value="glm-4">GLM-4</SelectItem>
                  <SelectItem value="glm-4-flash">GLM-4 Flash</SelectItem>
                  <SelectItem value="baichuan4">Baichuan 4</SelectItem>
                  <SelectItem value="moonshot-v1-8k">Moonshot (Kimi)</SelectItem>
                  <SelectItem value="doubao-lite">Doubao (字节)</SelectItem>
                  <SelectItem value="custom">自定义模型</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {model === 'custom' && (
              <div className="space-y-1.5">
                <Label className="text-xs">自定义模型 ID</Label>
                <Input value={customModel} onChange={(e) => setCustomModel(e.target.value)} placeholder="如 my-model-name" className="text-xs" />
                <p className="text-[10px] text-muted-foreground">输入 API 服务商支持的模型 ID</p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs">分析模式</Label>
              <Select value={analysisMode} onValueChange={(v) => setAnalysisMode(v as 'single' | 'dual')}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="single">单模型（快速，低成本）</SelectItem>
                  <SelectItem value="dual">双模型（初筛+精分析，高质量）</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">双模式先用便宜模型初筛，再用贵模型补充细节</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowSettings(false)} className="text-xs">取消</Button>
            <Button size="sm" onClick={handleSaveKey} className="text-xs">保存</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
