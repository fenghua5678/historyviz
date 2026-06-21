import { useState, lazy, Suspense } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { BookOpen, Users, GraduationCap, MessageSquare, LogIn, LogOut, Loader2 } from 'lucide-react'
import SearchBar from '@/components/SearchBar'
import ThemeToggle from '@/components/ThemeToggle'
import ErrorBoundary from '@/components/ErrorBoundary'
import ChatBubble from '@/components/ChatBubble'
import ChatPanel from '@/components/ChatPanel'

// 页面级代码分包
const Home = lazy(() => import('@/pages/Home'))
const TextListPage = lazy(() => import('@/pages/TextListPage'))
const TextDetailPage = lazy(() => import('@/pages/TextDetailPage'))
const PersonListPage = lazy(() => import('@/pages/PersonListPage'))
const PersonDetailPage = lazy(() => import('@/pages/PersonDetailPage'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const SearchResultsPage = lazy(() => import('@/pages/SearchResultsPage'))
const ComparePage = lazy(() => import('@/pages/ComparePage'))
const CharacterStudyPage = lazy(() => import('@/pages/CharacterStudyPage'))
const ForumPage = lazy(() => import('@/pages/ForumPage'))
const ForumPostPage = lazy(() => import('@/pages/ForumPostPage'))
const ForumNewPage = lazy(() => import('@/pages/ForumNewPage'))
const ForumListPage = lazy(() => import('@/pages/ForumListPage'))

// 页面加载占位
function PageLoader() {
  return (
    <div className="flex items-center justify-center py-32">
      <Loader2 className="w-5 h-5 animate-spin text-bamboo/50" />
    </div>
  )
}

// 顶部进度条
function TopProgress() {
  return <div className="fixed top-0 left-0 right-0 z-[100] h-0.5 bg-bamboo/20">
    <div className="h-full bg-bamboo animate-pulse" style={{
      animation: 'loading-bar 0.6s ease-in-out infinite',
    }} />
  </div>
}

function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const isAuthPage = location.pathname === '/login'
  const token = localStorage.getItem('token')

  if (isAuthPage) return <Suspense fallback={<PageLoader />}>{children}</Suspense>

  const isActive = (path: string) => location.pathname.startsWith(path)

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-sm border-b border-border">
        <div className="max-w-6xl mx-auto px-8 flex items-center justify-between h-14">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-7 h-7 rounded-md bg-gradient-to-br from-bamboo to-bamboo-deep flex items-center justify-center">
                <span className="text-[13px] font-brush text-white leading-none">典</span>
              </div>
              <span className="text-sm font-medium text-ink tracking-wide group-hover:text-bamboo transition-colors font-brush">
                典籍·重光
              </span>
            </Link>
            <div className="flex items-center gap-6">
              <Link to="/texts"
                className={`text-[13px] font-medium tracking-wide pb-0.5 border-b-2 transition-colors ${
                  isActive('/texts') || isActive('/') ? 'text-bamboo border-bamboo' : 'text-stone-gray border-transparent hover:text-ink'}`}>
                <BookOpen className="w-3.5 h-3.5 inline mr-1.5 opacity-70" />典籍
              </Link>
              <Link to="/persons"
                className={`text-[13px] font-medium tracking-wide pb-0.5 border-b-2 transition-colors ${
                  isActive('/persons') ? 'text-bamboo border-bamboo' : 'text-stone-gray border-transparent hover:text-ink'}`}>
                <Users className="w-3.5 h-3.5 inline mr-1.5 opacity-70" />人物
              </Link>
              <Link to="/forum"
                className={`text-[13px] font-medium tracking-wide pb-0.5 border-b-2 transition-colors ${
                  isActive('/forum') ? 'text-bamboo border-bamboo' : 'text-stone-gray border-transparent hover:text-ink'}`}>
                <MessageSquare className="w-3.5 h-3.5 inline mr-1.5 opacity-70" />论坛
              </Link>
              <Link to="/study"
                className={`text-[13px] font-medium tracking-wide pb-0.5 border-b-2 transition-colors ${
                  isActive('/study') ? 'text-bamboo border-bamboo' : 'text-stone-gray border-transparent hover:text-ink'}`}>
                <GraduationCap className="w-3.5 h-3.5 inline mr-1.5 opacity-70" />学习
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <SearchBar />
            <ThemeToggle />
            {token ? (
              <Button variant="ghost" size="sm"
                className="text-stone-gray text-[13px] hover:text-vermillion transition-colors"
                onClick={() => { localStorage.removeItem('token'); window.location.reload() }}>
                <LogOut className="w-3.5 h-3.5 mr-1.5" />退出
              </Button>
            ) : (
              <Link to="/login">
                <Button variant="ghost" size="sm" className="text-stone-gray text-[13px] hover:text-bamboo transition-colors">
                  <LogIn className="w-3.5 h-3.5 mr-1.5" />登录
                </Button>
              </Link>
            )}
          </div>
        </div>
      </nav>
      <div className="flex-1 page-enter" key={location.pathname}>
        {children}
      </div>
    </div>
  )
}

export default function App() {
  const [chatOpen, setChatOpen] = useState(false)

  return (
    <>
      <Layout>
        <ErrorBoundary>
          <Suspense fallback={<TopProgress />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/texts" element={<TextListPage />} />
              <Route path="/texts/:id" element={<TextDetailPage />} />
              <Route path="/persons" element={<PersonListPage />} />
              <Route path="/persons/:id" element={<PersonDetailPage />} />
              <Route path="/search" element={<SearchResultsPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/study" element={<CharacterStudyPage />} />
              <Route path="/forum" element={<ForumPage />} />
              <Route path="/forum/new" element={<ForumNewPage />} />
              <Route path="/forum/post/:id" element={<ForumPostPage />} />
              <Route path="/forum/category/:categoryId" element={<ForumListPage />} />
              <Route path="/forum/posts" element={<ForumListPage />} />
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </Layout>
      <ChatBubble isOpen={chatOpen} unreadCount={0} onClick={() => setChatOpen(v => !v)} />
      {chatOpen && <ChatPanel onClose={() => setChatOpen(false)} />}
    </>
  )
}
