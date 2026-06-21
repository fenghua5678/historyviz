import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/', async (req, res) => {
  const { textId, type } = req.query;
  const where: Record<string, unknown> = {};
  if (textId) where.textId = parseInt(textId as string, 10);
  if (type) where.type = type as string;

  const relations = await prisma.relation.findMany({ where, orderBy: { id: 'asc' } });
  res.json(relations);
});

export { router as relationsRouter };
