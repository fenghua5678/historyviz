import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/', async (_req, res) => {
  const persons = await prisma.person.findMany({
    orderBy: { name: 'asc' },
  });
  res.json(persons);
});

router.get('/:id', async (req, res) => {
  const person = await prisma.person.findUnique({
    where: { id: req.params.id },
    include: {
      relationsFrom: true,
      relationsTo: true,
    },
  });
  if (!person) {
    res.status(404).json({ error: 'Person not found' });
    return;
  }

  // 收集关系中的所有关联人物 ID，查名字
  const relatedIds = new Set<string>()
  for (const r of person.relationsFrom) relatedIds.add(r.toId)
  for (const r of person.relationsTo) relatedIds.add(r.fromId)
  relatedIds.delete(person.id)

  const relatedPersons = await prisma.person.findMany({
    where: { id: { in: [...relatedIds] } },
    select: { id: true, name: true },
  })
  const nameMap = new Map(relatedPersons.map(p => [p.id, p.name]))

  // 给每条关系附加对方名字
  const relationsFrom = person.relationsFrom.map(r => ({ ...r, otherName: nameMap.get(r.toId) || r.toId }))
  const relationsTo = person.relationsTo.map(r => ({ ...r, otherName: nameMap.get(r.fromId) || r.fromId }))

  res.json({ ...person, relationsFrom, relationsTo });
});

export { router as personsRouter };
