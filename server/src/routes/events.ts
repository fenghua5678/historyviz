import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/', async (req, res) => {
  const { textId, category } = req.query;
  const where: Record<string, unknown> = {};
  if (textId) where.textId = parseInt(textId as string, 10);
  if (category) where.category = category as string;

  const events = await prisma.event.findMany({
    where,
    orderBy: { order: 'asc' },
  });
  res.json(events);
});

export { router as eventsRouter };
