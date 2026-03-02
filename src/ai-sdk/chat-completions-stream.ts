import 'dotenv/config';
// 忽略自签名证书错误（仅用于开发环境）
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import { createOpenAI } from '@ai-sdk/openai';
import { streamText } from 'ai';
import { ProxyAgent, fetch as undiciFetch } from 'undici';

async function main() {
  const apiKey = process.env.SILICONFLOW_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    console.error('请在 .env 文件中设置 SILICONFLOW_API_KEY');
    process.exit(1);
  }

  const proxyUrl = 'http://127.0.0.1:8888';
  const proxyAgent = new ProxyAgent(proxyUrl);

  const siliconFlow = createOpenAI({
    baseURL: 'https://api.siliconflow.cn/v1',
    apiKey: apiKey,
    fetch: (url, init) => {
      return undiciFetch(url, { ...init, dispatcher: proxyAgent } as any) as unknown as Promise<Response>;
    },
  });

  try {
    console.log('正在请求模型 (流式对话)...');
    const result = streamText({
      model: siliconFlow.chat('Qwen/Qwen2.5-7B-Instruct'),
      system: '你是一个乐于助人的 AI 助手。',
      prompt: '请用一句话介绍一下你自己。',
    });

    console.log('Model response:');
    for await (const textPart of result.textStream) {
        process.stdout.write(textPart);
    }
    console.log(); // 换行

  } catch (error) {
    console.error('Error calling the model:', error);
  }
}

main();
