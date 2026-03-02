import 'dotenv/config';
import { tool } from "@langchain/core/tools";
import * as z from "zod";
import { ChatOpenAI } from "@langchain/openai";
import { ProxyAgent, fetch as undiciFetch } from 'undici';

// 忽略自签名证书错误（仅用于开发环境）
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const proxyUrl = 'http://127.0.0.1:8888';
const proxyAgent = new ProxyAgent(proxyUrl);

const getWeather = tool(
  async (input) => {
      console.log(`Getting weather for ${input.location}`);
      return `It's sunny in ${input.location}.`;
  },
  {
    name: "get_weather",
    description: "Get the weather at a location.",
    schema: z.object({
      location: z.string().describe("The location to get the weather for"),
    }),
  },
);

const model = new ChatOpenAI({
    modelName: "Qwen/Qwen2.5-7B-Instruct",
    apiKey: process.env.SILICONFLOW_API_KEY,
    configuration: {
        baseURL: "https://api.siliconflow.cn/v1",
        fetch: (url, init) => {
            return undiciFetch(url, { ...init, dispatcher: proxyAgent } as any) as unknown as Promise<Response>;
        },
    }
});

const modelWithTools = model.bindTools([getWeather]);  

const stream = await modelWithTools.stream("What's the weather like in Boston?");

console.log('Model response stream:');
let finalToolCalls: any[] = [];
// Accumulate all chunks to properly merge tool calls
let finalChunk: any = null;

for await (const chunk of stream) {
    if (chunk.content) {
        process.stdout.write(chunk.content as string);
    }
    if (!finalChunk) {
        finalChunk = chunk;
    } else {
        finalChunk = finalChunk.concat(chunk);
    }
}
console.log(); // Newline

if (finalChunk && finalChunk.tool_calls) {
    for (const tool_call of finalChunk.tool_calls) {
      // View tool calls made by the model
      console.log(`Tool: ${tool_call.name}`);
      console.log(`Args:`, tool_call.args);
    }
}