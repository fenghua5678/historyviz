import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

interface SearchText {
  id: number; title: string; source: string | null;
  matchField: string; context: string;
}

interface SearchPerson {
  id: string; name: string;
  matchField: string; context: string;
}

interface SearchEvent {
  id: string; title: string; textId: number | null;
  matchField: string; context: string;
}

router.get('/', async (req, res) => {
  const q = (req.query.q as string || '').trim();
  const scope = (req.query.scope as string) || 'all';

  if (!q || q.length < 1) {
    res.status(400).json({ error: '搜索关键词 "q" 不能为空' });
    return;
  }

  const results: { texts: SearchText[]; persons: SearchPerson[]; events: SearchEvent[] } = {
    texts: [], persons: [], events: [],
  };

  if (scope === 'all' || scope === 'texts') {
    const textsByTitle = await prisma.$queryRawUnsafe<
      Array<{ id: number; title: string; source: string | null; content: string }>
    >(
      `SELECT id, title, source, content FROM texts WHERE title % $1 OR title ILIKE '%' || $1 || '%' ORDER BY similarity(title, $1) DESC NULLS LAST LIMIT 20`,
      q
    );
    for (const t of textsByTitle) {
      results.texts.push({
        id: t.id, title: t.title, source: t.source,
        matchField: '标题',
        context: t.content.slice(0, 120),
      });
    }

    const textsByContent = await prisma.$queryRawUnsafe<
      Array<{ id: number; title: string; source: string | null; content: string }>
    >(
      `SELECT id, title, source, content FROM texts WHERE content % $1 OR content ILIKE '%' || $1 || '%' ORDER BY similarity(content, $1) DESC NULLS LAST LIMIT 20`,
      q
    );
    for (const t of textsByContent) {
      if (!results.texts.some(x => x.id === t.id)) {
        const idx = t.content.indexOf(q);
        const start = Math.max(0, idx - 40);
        results.texts.push({
          id: t.id, title: t.title, source: t.source,
          matchField: '正文',
          context: (start > 0 ? '…' : '') + t.content.slice(start, start + 150),
        });
      }
    }
  }

  if (scope === 'all' || scope === 'persons') {
    const persons = await prisma.person.findMany({
      where: {
        OR: [
          { name: { contains: q } },
          { fullName: { contains: q } },
          { description: { contains: q } },
          { origin: { contains: q } },
          { title: { contains: q } },
        ],
      },
      select: { id: true, name: true, fullName: true, description: true, origin: true, title: true },
      take: 20,
    });
    for (const p of persons) {
      const field = p.name.includes(q) || p.fullName?.includes(q) ? '名称'
        : p.title?.includes(q) ? '称号'
        : p.description?.includes(q) ? '描述'
        : '籍贯';
      results.persons.push({
        id: p.id, name: p.name, matchField: field,
        context: (p.description || p.origin || p.title || '').slice(0, 120),
      });
    }
  }

  if (scope === 'all' || scope === 'events') {
    const events = await prisma.event.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { description: { contains: q } },
        ],
      },
      select: { id: true, title: true, description: true, textId: true },
      take: 20,
    });
    for (const e of events) {
      results.events.push({
        id: e.id, title: e.title, textId: e.textId,
        matchField: e.title.includes(q) ? '事件标题' : '事件描述',
        context: e.description.slice(0, 120),
      });
    }
  }

  res.json(results);
});

export { router as searchRouter };
