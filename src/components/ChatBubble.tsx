import { MessageCircle, X } from 'lucide-react'

interface Props {
  isOpen: boolean
  unreadCount: number
  onClick: () => void
}

export default function ChatBubble({ isOpen, unreadCount, onClick }: Props) {
  return (
    <button
      onClick={onClick}
      className={`fixed bottom-6 right-6 z-50 flex items-center justify-center rounded-full shadow-lg transition-all duration-300 ${
        isOpen
          ? 'w-10 h-10 bg-white border border-border text-stone-gray hover:text-ink'
          : 'w-12 h-12 bg-bamboo text-white hover:bg-bamboo-deep'
      }`}
      title={isOpen ? '关闭对话' : 'AI 古籍助手'}
    >
      {isOpen ? (
        <X className="w-5 h-5" />
      ) : (
        <>
          <MessageCircle className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-vermillion text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </>
      )}
    </button>
  )
}
