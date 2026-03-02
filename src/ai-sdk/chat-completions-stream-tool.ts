import 'dotenv/config';
// 忽略自签名证书错误（仅用于开发环境）
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

import { createOpenAI } from '@ai-sdk/openai';
import { streamText, tool } from 'ai';
import { z } from 'zod';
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
    const result = streamText({
      model: siliconFlow.chat('Qwen/Qwen2.5-7B-Instruct'),
      system: '你是一个天气助手。请使用 getWeather 工具查询天气并回答用户的问题。不要输出 XML 标签或工具调用的原始文本，只输出自然语言回复。',
      prompt: '今天北京的天气怎么样？需要带伞吗？',
      tools: {
        getWeather: tool({
          description: '获取指定城市的天气信息',
          parameters: z.object({
            city: z.string().describe('城市名称，必须提供，例如：北京、上海'),
          }),
          execute: async (args) => {
            const { city } = args || {};
            const cityName = city || '北京';
            console.log(`正在查询 ${cityName} 的天气...`);
            const weatherData: Record<string, string> = {
              '北京': '晴朗，气温 25°C，微风',
              '上海': '小雨，气温 20°C，东南风',
              '广州': '多云，气温 28°C，无风',
            };
            return weatherData[cityName] || '暂无该城市天气数据';
          },
        }),
      },
      maxSteps: 5,
    });

    console.log('Model response:');
    for await (const textPart of result.textStream) {
        process.stdout.write(textPart);
    }
    console.log(); // 换行
    
    // 打印工具调用详情（如果有）
    const toolCalls = await result.toolCalls;
    if (toolCalls && toolCalls.length > 0) {
        console.log('\nTool calls made:');
        toolCalls.forEach(call => {
            const args = call.args || (call as any).input;
            console.log(`- ${call.toolName}(${JSON.stringify(args)})`);
        });
    }

  } catch (error) {
    console.error('Error calling the model:', error);
  }
}

main();
