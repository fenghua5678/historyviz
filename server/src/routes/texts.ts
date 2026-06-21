import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/', async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page as string) || 0);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 0));
  const all = req.query.all === 'true' || (!page && !limit);

  const select = { id: true, title: true, source: true, createdAt: true } as const;
  const orderBy = { id: 'asc' as const };

  if (all) {
    const texts = await prisma.text.findMany({ select, orderBy });
    res.json({ texts, total: texts.length });
    return;
  }

  const [texts, total] = await Promise.all([
    prisma.text.findMany({ select, orderBy, skip: (page - 1) * limit, take: limit }),
    prisma.text.count(),
  ]);
  res.json({ texts, total, page, limit, totalPages: Math.ceil(total / limit) });
});

router.get('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const text = await prisma.text.findUnique({ where: { id } });
  if (!text) {
    res.status(404).json({ error: 'Text not found' });
    return;
  }
  res.json(text);
});

router.get('/:id/analysis', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }

  const text = await prisma.text.findUnique({ where: { id } });
  if (!text) {
    res.status(404).json({ error: 'Text not found' });
    return;
  }

  const persons = await prisma.person.findMany({
    where: { texts: { some: { textId: id } } },
  });

  const relations = await prisma.relation.findMany({
    where: { textId: id },
  });

  const events = await prisma.event.findMany({
    where: { textId: id },
    orderBy: { order: 'asc' },
  });

  const mappedRelations = relations.map(r => ({
    ...r,
    from: r.fromId,
    to: r.toId,
  }));

  res.json({ text, persons, relations: mappedRelations, events });
});

router.post('/', async (req, res) => {
  const { title, source, content } = req.body;
  if (!title || !content) {
    res.status(400).json({ error: 'Title and content are required' });
    return;
  }
  const text = await prisma.text.create({
    data: { title, source, content },
  });
  res.status(201).json(text);
});

router.patch('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const { title, source } = req.body;
  const data: Record<string, string | null> = {};
  if (title !== undefined) data.title = title;
  if (source !== undefined) data.source = source || null;
  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Nothing to update' });
    return;
  }
  try {
    const text = await prisma.text.update({ where: { id }, data });
    res.json(text);
  } catch {
    res.status(404).json({ error: 'Text not found' });
  }
});

router.delete('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: 'Invalid id' });
    return;
  }
  const text = await prisma.text.findUnique({ where: { id } });
  if (!text) {
    res.status(404).json({ error: 'Text not found' });
    return;
  }
  await prisma.$transaction([
    prisma.personOnText.deleteMany({ where: { textId: id } }),
    prisma.relation.deleteMany({ where: { textId: id } }),
    prisma.event.deleteMany({ where: { textId: id } }),
    prisma.annotation.deleteMany({ where: { textId: id } }),
    prisma.text.delete({ where: { id } }),
  ]);
  res.json({ success: true });
});

router.get('/:id/translation', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const t = await prisma.translation.findUnique({ where: { textId: id } });
  if (!t) { res.status(404).json({ error: 'No cached translation' }); return; }
  res.json(t);
});

router.put('/:id/translation', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: 'Invalid id' }); return; }
  const { content } = req.body;
  if (!content) { res.status(400).json({ error: 'Content required' }); return; }
  const t = await prisma.translation.upsert({
    where: { textId: id },
    update: { content },
    create: { textId: id, content },
  });
  res.json(t);
});

export { router as textsRouter };
