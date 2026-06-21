/**
 * LLM API 调用客户端
 * 统一处理 fetch、超时、AbortController
 */

export function anySignal(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const sig of signals) {
    if (sig.aborted) {
      controller.abort(sig.reason);
      return controller.signal;
    }
    sig.addEventListener('abort', () => controller.abort(sig.reason), { once: true });
  }
  return controller.signal;
}

interface LLMCallOptions {
  apiKey: string;
  endpoint?: string;
  model?: string;
  temperature?: number;
  signal?: AbortSignal;
  timeoutMs?: number;
  responseFormat?: 'json_object' | 'text';
}

interface LLMMessage {
  role: 'system' | 'user';
  content: string;
}

export async function callLLM(
  messages: LLMMessage[],
  options: LLMCallOptions,
): Promise<string> {
  const {
    apiKey,
    endpoint = 'https://api.openai.com/v1/chat/completions',
    model = 'gpt-4o-mini',
    temperature = 0.3,
    signal: externalSignal,
    timeoutMs = 90000,
    responseFormat = 'text',
  } = options;

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature,
  };

  // 仅 OpenAI 端点添加 json_object 模式
  if (responseFormat === 'json_object' && endpoint.includes('api.openai.com')) {
    body.response_format = { type: 'json_object' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const signal = externalSignal
    ? anySignal([externalSignal, controller.signal])
    : controller.signal;

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`LLM API error (${res.status}): ${err.slice(0, 200)}`);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error('Empty LLM response');
    return content;
  } finally {
    clearTimeout(timeoutId);
  }
}
