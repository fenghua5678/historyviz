import { Component } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface State {
  error: Error | null
  stack: string | null
}

export default class ErrorBoundary extends Component<{ children: React.ReactNode }, State> {
  state: State = { error: null, stack: null }

  static getDerivedStateFromError(error: Error) {
    return { error, stack: error.stack || null }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info)
  }

  render() {
    if (this.state.error) {
      const stackLines = this.state.stack?.split('\n').slice(0, 6) || []
      return (
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center max-w-lg px-8">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-vermillion" />
            </div>
            <h2 className="text-lg font-serif text-ink mb-2">页面出错了</h2>
            <p className="text-[13px] text-stone-gray mb-2 leading-relaxed">
              {this.state.error.message || '组件渲染异常'}
            </p>
            {stackLines.length > 0 && (
              <pre className="text-[10px] text-stone-gray/60 text-left bg-muted rounded p-2 mb-6 overflow-x-auto max-h-[120px]">{stackLines.join('\n')}</pre>
            )}
            <div className="flex items-center justify-center gap-3">
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => { window.location.href = '/' }}
              >
                <Home className="w-3.5 h-3.5" />
                返回首页
              </Button>
              <Button
                size="sm"
                className="gap-1.5 bg-bamboo hover:bg-bamboo-deep text-white"
                onClick={() => { window.location.reload() }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                刷新页面
              </Button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
