import { useState } from 'react'
import type { CharacterEntry } from '@/hooks/useCharacterBank'
import { BookOpen } from 'lucide-react'

interface Props {
  entry: CharacterEntry
  onRate: (difficulty: 1 | 2 | 3) => void
}

export default function CharacterCard({ entry, onRate }: Props) {
  const [flipped, setFlipped] = useState(false)

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative w-72 h-40 cursor-pointer"
        style={{ perspective: '800px' }}
        onClick={() => setFlipped(!flipped)}
      >
        <div
          className="absolute inset-0 transition-transform duration-500"
          style={{ transformStyle: 'preserve-3d', transform: flipped ? 'rotateY(180deg)' : 'rotateY(0)' }}
        >
          {/* 正面 */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center bg-white border border-border rounded-xl shadow-sm"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <span className="text-5xl font-serif text-ink mb-2">{entry.character}</span>
            <span className="text-sm text-stone-gray">{entry.pinyin}</span>
            <p className="text-[10px] text-stone-gray/60 mt-3">点击翻转查看释义</p>
          </div>

          {/* 背面 */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center bg-bamboo-light/40 border border-bamboo/20 rounded-xl shadow-sm p-4"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            <p className="text-[14px] font-serif text-ink text-center leading-relaxed mb-3">{entry.meaning}</p>
            <div className="flex items-center gap-1 text-[10px] text-stone-gray">
              <BookOpen className="w-3 h-3" />
              <span>{entry.sourceText}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 评级按钮 */}
      {flipped && (
        <div className="flex gap-2 mt-4">
          <button
            onClick={(e) => { e.stopPropagation(); setFlipped(false); onRate(1) }}
            className="px-4 py-1.5 text-[12px] font-medium rounded-full bg-bamboo text-white hover:bg-bamboo-deep transition-colors"
          >
            认识
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setFlipped(false); onRate(2) }}
            className="px-4 py-1.5 text-[12px] font-medium rounded-full bg-amber-100 text-amber-700 hover:bg-amber-200 transition-colors"
          >
            模糊
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); setFlipped(false); onRate(3) }}
            className="px-4 py-1.5 text-[12px] font-medium rounded-full bg-red-50 text-vermillion hover:bg-red-100 transition-colors"
          >
            不认识
          </button>
        </div>
      )}
    </div>
  )
}
