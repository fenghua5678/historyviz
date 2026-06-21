interface Props { size?: 'sm' | 'lg'; glow?: boolean }

export default function Logo({ size = 'sm', glow = false }: Props) {
  if (size === 'lg') {
    return (
      <div className="flex flex-col items-center">
        <span className="text-6xl text-bamboo-deep tracking-widest leading-tight font-brush text-center" style={{ lineHeight: 1.3 }}>
          典籍·重光
        </span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <div className="w-7 h-7 rounded-md bg-gradient-to-br from-bamboo to-bamboo-deep flex items-center justify-center">
        <span className="text-[15px] text-white leading-none font-brush">典</span>
      </div>
      <span className="text-sm text-ink tracking-wide font-brush">典籍·重光</span>
    </div>
  )
}
