// 清除长文本的截断翻译缓存
import { prisma } from '../src/lib/prisma.js'

async function main() {
  const texts = await prisma.text.findMany({
    include: { translation: true },
  })

  let cleared = 0
  for (const t of texts) {
    if (t.translation && t.content.length > 3000 && t.translation.content.length < t.content.length * 0.3) {
      await prisma.translation.delete({ where: { textId: t.id } })
      console.log(`🗑 ${t.title} (原文 ${t.content.length} 字, 缓存仅 ${t.translation.content.length} 字)`)
      cleared++
    }
  }

  console.log(`\n清除 ${cleared} 条截断缓存`)
  await prisma.$disconnect()
}

main()
