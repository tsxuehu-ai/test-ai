import 'dotenv/config';
import { stream } from '@mariozechner/pi-ai';
import type { Model, Context } from '@mariozechner/pi-ai';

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
    maxTokens: 4096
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

    const context: Context = {
        messages: [
            { role: 'user', content: '你好，请用一句话介绍你自己。' }
        ]
    };

    console.log('正在发送请求到 SiliconFlow (Qwen/Qwen2.5-7B-Instruct)...');
    
    try {
        const s = stream(siliconFlowModel, context, {
            apiKey: apiKey
        });

        for await (const event of s) {
            switch (event.type) {
                case 'text_delta':
                    process.stdout.write(event.delta);
                    break;
                case 'text_end':
                    console.log('\n');
                    break;
                case 'error':
                    console.error('Error:', event.error);
                    break;
            }
        }

    } catch (error) {
        console.error('Error executing request:', error);
    }
}

main();
