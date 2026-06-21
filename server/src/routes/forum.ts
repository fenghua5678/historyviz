import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads')

const router = Router();

// 文件上传
router.post('/upload', async (req, res) => {
  const { filename, data } = req.body
  if (!filename || !data) { res.status(400).json({ error: 'filename and data required' }); return }

  // 安全：只保留文件名，限制扩展名
  const ext = path.extname(filename).toLowerCase()
  const allowed = ['.jpg','.jpeg','.png','.gif','.webp','.pdf','.txt','.docx','.zip']
  if (!allowed.includes(ext)) { res.status(400).json({ error: `不支持的文件类型: ${ext}` }); return }

  const safeName = Date.now() + '_' + Math.random().toString(36).slice(2, 8) + ext
  const buffer = Buffer.from(data, 'base64')

  if (buffer.length > 10 * 1024 * 1024) { res.status(400).json({ error: '文件最大 10MB' }); return }

  fs.writeFileSync(path.join(UPLOAD_DIR, safeName), buffer)
  res.json({ url: `/uploads/${safeName}`, filename, size: buffer.length })
})

// 分类列表
router.get('/categories', async (_req, res) => {
  const categories = await prisma.forumCategory.findMany({
    include: { _count: { select: { posts: true } } },
    orderBy: { id: 'asc' },
  });
  res.json(categories.map(c => ({ id: c.id, name: c.name, icon: c.icon, desc: c.desc, postCount: c._count.posts })));
});

// 帖子列表（支持分类筛选）
router.get('/posts', async (req, res) => {
  const categoryId = req.query.category ? parseInt(req.query.category as string) : undefined;
  const page = Math.max(1, parseInt((req.query.page as string) || '1'));
  const limit = 20;
  const where = categoryId ? { categoryId } : {};
  const [posts, total] = await Promise.all([
    prisma.forumPost.findMany({
      where,
      include: { category: { select: { id: true, name: true } }, _count: { select: { replies: true } } },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.forumPost.count({ where }),
  ]);
  res.json({ posts: posts.map(p => ({ ...p, replyCount: p._count.replies })), total, page, totalPages: Math.ceil(total / limit) });
});

// 帖子详情（含回复）
router.get('/posts/:id', async (req, res) => {
  const post = await prisma.forumPost.findUnique({
    where: { id: parseInt(req.params.id) },
    include: {
      category: { select: { id: true, name: true } },
      replies: { orderBy: { createdAt: 'asc' } },
    },
  });
  if (!post) { res.status(404).json({ error: '帖子不存在' }); return; }
  res.json(post);
});

// 发帖
router.post('/posts', async (req, res) => {
  const { title, content, author, categoryId } = req.body;
  if (!title?.trim() || !content?.trim() || !categoryId) {
    res.status(400).json({ error: '标题、内容、分类不能为空' }); return;
  }
  const post = await prisma.forumPost.create({
    data: { title: title.trim(), content: content.trim(), author: author || '匿名', categoryId },
    include: { category: { select: { id: true, name: true } } },
  });
  res.json(post);
});

// 回复
router.post('/posts/:id/replies', async (req, res) => {
  const { content, author } = req.body;
  if (!content?.trim()) { res.status(400).json({ error: '回复内容不能为空' }); return; }
  const reply = await prisma.forumReply.create({
    data: { content: content.trim(), author: author || '匿名', postId: parseInt(req.params.id) },
  });
  res.json(reply);
});

// 点赞
router.post('/posts/:id/like', async (req, res) => {
  const post = await prisma.forumPost.update({
    where: { id: parseInt(req.params.id) },
    data: { likes: { increment: 1 } },
    select: { likes: true },
  });
  res.json(post);
});

// 取消点赞
router.delete('/posts/:id/like', async (req, res) => {
  const post = await prisma.forumPost.findUnique({
    where: { id: parseInt(req.params.id) },
    select: { likes: true },
  });
  if (!post) { res.status(404).json({ error: '帖子不存在' }); return; }
  const updated = await prisma.forumPost.update({
    where: { id: parseInt(req.params.id) },
    data: { likes: Math.max(0, post.likes - 1) },
    select: { likes: true },
  });
  res.json(updated);
});

// 删帖（需登录；管理员可删任意，用户仅可删自己发的）
router.delete('/posts/:id', async (req, res) => {
  if (!req.user) { res.status(401).json({ error: '请先登录' }); return; }
  const post = await prisma.forumPost.findUnique({ where: { id: parseInt(req.params.id) }, select: { author: true } });
  if (!post) { res.status(404).json({ error: '帖子不存在' }); return; }
  if (req.user.role !== 'admin' && req.user.username !== post.author) {
    res.status(403).json({ error: '只能删除自己的帖子' }); return;
  }
  await prisma.forumPost.delete({ where: { id: parseInt(req.params.id) } }).catch(() => {});
  res.json({ ok: true });
});

// 删回复（需登录；管理员可删任意，用户仅可删自己发的）
router.delete('/replies/:id', async (req, res) => {
  if (!req.user) { res.status(401).json({ error: '请先登录' }); return; }
  const reply = await prisma.forumReply.findUnique({ where: { id: parseInt(req.params.id) }, select: { author: true } });
  if (!reply) { res.status(404).json({ error: '回复不存在' }); return; }
  if (req.user.role !== 'admin' && req.user.username !== reply.author) {
    res.status(403).json({ error: '只能删除自己的回复' }); return;
  }
  await prisma.forumReply.delete({ where: { id: parseInt(req.params.id) } }).catch(() => {});
  res.json({ ok: true });
});

export { router as forumRouter };
