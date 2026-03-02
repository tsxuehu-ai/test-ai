import 'dotenv/config';
import { Agent, type AgentMessage, type AgentTool } from "@mariozechner/pi-agent-core";
import { type Model, stream } from "@mariozechner/pi-ai";
import { Type } from "@sinclair/typebox";

// 忽略自签名证书错误（仅用于开发环境）
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// SiliconFlow configuration
const siliconFlowModel: Model<'openai-completions'> = {
    id: 'Qwen/Qwen2.5-7B-Instruct',
    name: 'Qwen 2.5 7B Instruct (SiliconFlow)',
    api: 'openai-completions',
    provider: 'siliconflow',
    baseUrl: 'https://api.siliconflow.cn/v1',
    reasoning: false,
    input: ['text'],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 32768,
    maxTokens: 4096,
    compat: {
        maxTokensField: 'max_tokens'
    }
};

async function main() {
    const apiKey = process.env.SILICONFLOW_API_KEY;
    if (!apiKey) {
        console.error('Please set SILICONFLOW_API_KEY in .env file');
        process.exit(1);
    }

    // Set proxy environment variables
    process.env.HTTPS_PROXY = 'http://127.0.0.1:8888';
    process.env.HTTP_PROXY = 'http://127.0.0.1:8888';

    // Define a simple tool
    const tools: AgentTool[] = [{
        name: 'get_current_time',
        label: 'Get Time',
        description: 'Get the current time',
        parameters: Type.Object({}),
        execute: async (toolCallId, params, signal, onUpdate) => {
            return {
                content: [{ type: 'text', text: new Date().toLocaleString() }],
                details: {},
                isError: false
            };
        }
    }];

    const agent = new Agent({
        initialState: {
            systemPrompt: "You are a helpful assistant. Use tools when necessary.",
            model: siliconFlowModel,
            tools: tools,
            messages: [],
            thinkingLevel: "off"
        },
        convertToLlm: (messages: AgentMessage[]) => messages.filter(m => ['system', 'user', 'assistant', 'toolResult'].includes(m.role)) as any,
        getApiKey: async (provider) => apiKey,
        streamFn: undefined,
        steeringMode: "all"
    });

    agent.subscribe((event) => {
        if (event.type === 'message_update') {
             if (event.assistantMessageEvent.type === 'text_delta') {
                 process.stdout.write(event.assistantMessageEvent.delta);
             }
        } else if (event.type === 'tool_execution_start') {
             console.log(`\n[Executing tool: ${event.toolName}]`);
        } else if (event.type === 'tool_execution_end') {
             console.log(`\n[Tool result: ${JSON.stringify(event.result.content)}]`);
        } else if (event.type === 'error') {
             console.error('\nError:', event.error);
        } else if (event.type === 'agent_end') {
             console.log('\n[Agent finished]');
        }
    });

    console.log('User: What time is it?');
    await agent.prompt("What time is it?");
}

main();
