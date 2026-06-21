import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res) => {
  const { textId } = req.query;
  if (!textId) {
    res.status(400).json({ error: 'textId is required' });
    return;
  }
  const annotations = await prisma.annotation.findMany({
    where: { textId: parseInt(textId as string, 10) },
    include: { user: { select: { id: true, username: true } } },
    orderBy: { createdAt: 'asc' },
  });
  res.json(annotations);
});

// Protected: requires valid JWT token
router.post('/', authenticate, async (req, res) => {
  const { content, textRange, textId } = req.body;
  if (!content || !textId) {
    res.status(400).json({ error: 'content and textId are required' });
    return;
  }
  const annotation = await prisma.annotation.create({
    data: {
      content,
      textRange: textRange || undefined,
      textId: parseInt(textId, 10),
      userId: req.user!.userId,
    },
    include: { user: { select: { id: true, username: true } } },
  });
  res.status(201).json(annotation);
});

export { router as annotationsRouter };
