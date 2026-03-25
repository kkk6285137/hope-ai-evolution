# HopeAI

本地小模型持续进化框架 —— 让大模型教小模型，逐步把能力迁移到本地。

## 当前阶段：Step 2 - 统一 Client

统一 IAIClient 接口，让调用方不关心底层是本地 Ollama 还是远程 Anthropic。

## 前提条件

1. **安装 Node.js** (v18+)
2. **安装 Ollama** 并下载模型：
   ```bash
   ollama pull qwen2.5-coder:7b
   ```
3. **确认 Ollama 服务已运行：**
   ```bash
   ollama list
   ```
4. **（可选）设置 Anthropic API Key：**
   ```bash
   # Windows PowerShell
   $env:ANTHROPIC_API_KEY="sk-ant-..."

   # Linux / macOS
   export ANTHROPIC_API_KEY="sk-ant-..."
   ```

## 快速开始

```bash
# 安装依赖
npm install

# 两个模型都测试（需要 ANTHROPIC_API_KEY）
npm run dev

# 只测试本地 Ollama
npm run dev -- --ollama-only

# 只测试 Anthropic
npm run dev -- --anthropic-only
```

## 项目结构

```
hope-ai/
├── src/
│   ├── types.ts              # 统一类型定义（IAIClient, Message, AIClientError）
│   ├── ai-client.ts          # 工厂函数 createClient() + 统一导出
│   ├── clients/
│   │   ├── ollama-client.ts  # Ollama 本地客户端
│   │   └── anthropic-client.ts # Anthropic 远程客户端
│   └── index.ts              # 验证脚本（Step 2）
├── package.json
├── tsconfig.json
└── README.md
```

## 统一接口

```typescript
import { createClient } from "./ai-client.js";

// 创建客户端 - 接口完全一致
const local = createClient("ollama");
const remote = createClient("anthropic");

// 调用方式相同
const reply1 = await local.ask("你好");
const reply2 = await remote.ask("你好");

// 多轮对话
const reply3 = await local.chat([
  { role: "user", content: "你好" },
  { role: "assistant", content: "你好！" },
  { role: "user", content: "今天天气怎么样？" },
], { systemPrompt: "你是一个助手", timeoutMs: 10000 });
```

## 路线图

- [x] Step 1: TS 直连 Ollama，验证本地推理
- [x] Step 2: 封装统一 Client（大模型 + 小模型统一接口）
- [ ] Step 3: 最简路由逻辑
- [ ] Step 4: 语料自动收集
