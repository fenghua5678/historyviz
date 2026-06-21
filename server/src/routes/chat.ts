import { Router } from 'express';

const router = Router();

const SYSTEM_BASE = `你是 HistoryViz 的古籍阅读助手。你帮用户理解中国古代典籍，回答关于历史、人物、事件、文言文释义的问题。
要求：
- 用简洁通顺的白话回答，像一位博学的朋友在聊天
- 涉及文言文时，先给原文，再给翻译和解释
- 涉及历史人物时，补充朝代、身份、相关事件
- 回答控制在 300 字以内，除非用户明确要求详细展开`;

router.post('/stream', async (req, res) => {
  const { messages, context } = req.body;

  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: 'messages array is required' });
    return;
  }

  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    res.status(400).json({ error: 'API Key 未配置' });
    return;
  }

  // 构建 system prompt
  let systemContent = SYSTEM_BASE;
  if (context?.textTitle) {
    systemContent += `\n\n用户当前正在阅读《${context.textTitle}》。`;
    if (context.textContent) {
      const excerpt = context.textContent.slice(0, 5000);
      systemContent += `\n\n以下是当前典籍的原文片段（前${excerpt.length}字），请结合这段内容回答用户的问题：\n\n${excerpt}`;
    }
  }

  // 处理消息中的文件
  const chatMessages = [
    { role: 'system', content: systemContent },
    ...messages.map((m: any) => {
      if (m.file?.type === 'image') {
        return {
          role: m.role,
          content: [
            { type: 'image_url', image_url: { url: m.file.content } },
            ...(m.content ? [{ type: 'text', text: m.content }] : []),
          ],
        }
      }
      if (m.file?.type === 'text') {
        return {
          role: m.role,
          content: m.content
            ? `[文件: ${m.file.name}]\n${m.file.content}\n\n---\n${m.content}`
            : `[文件: ${m.file.name}]\n${m.file.content}`,
        }
      }
      return { role: m.role, content: m.content }
    }),
  ];

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const response = await fetch(process.env.OPENAI_ENDPOINT!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Bearer ${key}`,
      },
      body: Buffer.from(JSON.stringify({
        model: process.env.OPENAI_MODEL || 'deepseek-chat',
        messages: chatMessages,
        stream: true,
        temperature: 0.7,
        max_tokens: 800,
      }), 'utf-8'),
      signal: AbortSignal.timeout(120000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      sendEvent('error', { message: `API ${response.status}: ${errText.slice(0, 200)}` });
      res.end();
      return;
    }

    const reader = response.body;
    if (!reader) {
      sendEvent('error', { message: 'No response body' });
      res.end();
      return;
    }

    // DeepSeek/OpenAI 兼容流式解析
    let buffer = '';
    const onChunk = (chunk: Buffer) => {
      buffer += chunk.toString('utf-8');
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            sendEvent('delta', { content: delta });
          }
        } catch {
          // 跳过解析失败的行
        }
      }
    };

    // Web ReadableStream 处理
    try {
      const decoder = new TextDecoder()
      const webReader = reader.getReader()
      while (true) {
        const { done, value } = await webReader.read()
        if (done) break
        onChunk(Buffer.from(value))
      }
      sendEvent('done', {})
      res.end()
    } catch (err) {
      sendEvent('error', { message: (err as Error).message })
      res.end()
    }
  } catch (err) {
    sendEvent('error', { message: (err as Error).message });
    res.end();
  }
});

export { router as chatRouter };
