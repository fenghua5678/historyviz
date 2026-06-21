import { prisma } from '../src/lib/prisma.js'

const CATS = [
  { name: '史记讨论', icon: '📜', desc: '讨论史记中的人物、事件、世系' },
  { name: '经典解读', icon: '📖', desc: '论语、道德经、孟子、庄子等经典研读' },
  { name: '学习交流', icon: '🎓', desc: '古文学习方法、生僻字请教、翻译讨论' },
  { name: '资源分享', icon: '📎', desc: '古籍资源、电子书、学习工具推荐' },
  { name: '水榭茶馆', icon: '🍵', desc: '闲聊、灌水、随便聊聊' },
]

async function main() {
  for (const c of CATS) {
    const existing = await prisma.forumCategory.findUnique({ where: { name: c.name } })
    if (existing) { console.log(`  ⏭ ${c.name}`); continue }
    await prisma.forumCategory.create({ data: c })
    console.log(`  ✅ ${c.name}`)
  }
  await prisma.$disconnect()
}

main()
