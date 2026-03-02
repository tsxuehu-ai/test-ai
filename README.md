# SiliconFlow AI SDK Demo

This project demonstrates how to use the Vercel AI SDK with SiliconFlow (Pro/moonshotai/Kimi-K2.5).

## Setup

1.  Install dependencies:
    ```bash
    npm install
    ```

2.  Create a `.env` file in the root directory and add your SiliconFlow API key:
    ```env
    SILICONFLOW_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
    ```

## Run

Run the demo:

```bash
npm start
```

## Code Structure

-   `index.ts`: Main entry point. Configures the OpenAI provider to point to SiliconFlow's API and sends a request to the Kimi-K2.5 model.
