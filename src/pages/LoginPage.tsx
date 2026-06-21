import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'

export default function LoginPage() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        const res = await api.login(username, password)
        localStorage.setItem('token', res.token)
        toast.success('登录成功')
        navigate('/texts')
      } else {
        await api.register(username, email, password)
        const res = await api.login(username, password)
        localStorage.setItem('token', res.token)
        toast.success('注册并登录成功')
        navigate('/texts')
      }
    } catch (err) {
      toast.error((err as Error).message)
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      {/* Logo 区 */}
      <div className="text-center mb-8">
        <span className="text-4xl font-serif text-bamboo mb-3 block tracking-wider">史</span>
        <h1 className="text-xl font-serif text-ink font-semibold tracking-wide">典籍重光</h1>
        <p className="text-sm text-stone-gray mt-1.5">让每一部古籍都能被读懂</p>
      </div>

      {/* 卡片 */}
      <div className="w-full max-w-sm bg-white border border-border rounded-2xl shadow-sm p-8">
        {/* Tab 切换 */}
        <div className="flex mb-6 bg-muted rounded-lg p-0.5">
          <button
            onClick={() => setMode('login')}
            className={`flex-1 py-2 text-[14px] font-medium rounded-md transition-all ${
              mode === 'login' ? 'bg-white text-bamboo shadow-sm' : 'text-stone-gray hover:text-ink'
            }`}
          >
            登录
          </button>
          <button
            onClick={() => setMode('register')}
            className={`flex-1 py-2 text-[14px] font-medium rounded-md transition-all ${
              mode === 'register' ? 'bg-white text-bamboo shadow-sm' : 'text-stone-gray hover:text-ink'
            }`}
          >
            注册
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="username" className="block text-[12px] font-medium text-ink mb-1.5">用户名</label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="rounded-xl border-border focus-visible:ring-bamboo h-10 text-[14px]"
            />
          </div>
          {mode === 'register' && (
            <div>
              <label htmlFor="email" className="block text-[12px] font-medium text-ink mb-1.5">邮箱</label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="rounded-xl border-border focus-visible:ring-bamboo h-10 text-[14px]"
              />
            </div>
          )}
          <div>
            <label htmlFor="password" className="block text-[12px] font-medium text-ink mb-1.5">密码</label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="rounded-xl border-border focus-visible:ring-bamboo h-10 text-[14px]"
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full bg-bamboo hover:bg-bamboo-deep text-white rounded-xl h-10 text-[14px] font-medium mt-2"
          >
            {loading ? '请稍候...' : mode === 'login' ? '登录' : '注册'}
          </Button>
        </form>
      </div>
    </div>
  )
}
