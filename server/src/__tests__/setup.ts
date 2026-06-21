import { afterAll } from 'vitest';

// Note: Migrations are applied manually once via:
//   DATABASE_URL="postgresql://postgres@localhost:5432/historyviz_test?schema=public" npx prisma migrate deploy
// This only needs to be repeated when new migrations are added.

afterAll(async () => {
  const { PrismaClient } = await import('@prisma/client');
  const prisma = new PrismaClient();
  await prisma.text.deleteMany({ where: { title: { startsWith: '__TEST_' } } });
  await prisma.user.deleteMany({ where: { username: { startsWith: '__test__' } } });
  await prisma.$disconnect();
});
