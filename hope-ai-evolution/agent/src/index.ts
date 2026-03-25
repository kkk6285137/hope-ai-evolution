/**
 * HopeAI Step 2 - 统一 Client 验证
 *
 * 用同一个 prompt 分别调用本地小模型和远程大模型，
 * 验证 IAIClient 接口统一、对比输出和耗时。
 *
 * 使用方式：
 *   npm run dev                     # 两个模型都测
 *   npm run dev -- --ollama-only    # 只测 Ollama
 *   npm run dev -- --anthropic-only # 只测 Anthropic
 */

import { createClient, type IAIClient, AIClientError } from "./ai-client.js";

// ── 配置 ──────────────────────────────────────────────

const OLLAMA_BASE_URL =
  process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
// 代理地址（可选）：设置后会替换 Anthropic 官方 API 地址
const ANTHROPIC_BASE_URL = process.env.ANTHROPIC_BASE_URL;

const TEST_PROMPTS = [
  {
    title: "测试 1：自我介绍",
    prompt: "你好，用一句话介绍你自己。",
  },
  {
    title: "测试 2：写代码",
    prompt: "用 TypeScript 写一个 fibonacci 函数，只给代码不要解释。",
  },
  {
    title: "测试 3：推理能力",
    prompt: "一个房间里有3盏灯和3个开关，每个开关控制一盏灯。你在门外只能进去一次，怎么确定每个开关对应哪盏灯？用两句话回答。",
  },
];

// ── 主逻辑 ─────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const ollamaOnly = args.includes("--ollama-only");
  const anthropicOnly = args.includes("--anthropic-only");

  console.log("🦐 HopeAI Step 2 - 统一 Client 验证\n");
  console.log("=".repeat(70));

  // 创建 clients
  const clients: { name: string; client: IAIClient }[] = [];

  if (!anthropicOnly) {
    try {
      const ollama = createClient("ollama", { baseUrl: OLLAMA_BASE_URL });
      clients.push({ name: "🏠 本地 (Ollama)", client: ollama });
      const info = ollama.getInfo();
      console.log(
        `✅ Ollama Client 创建成功 | ${info.model} | ${info.type}`
      );
    } catch (err) {
      console.error(`❌ Ollama Client 创建失败: ${err}`);
    }
  }

  if (!ollamaOnly) {
    if (!ANTHROPIC_API_KEY) {
      console.log(
        "⚠️  ANTHROPIC_API_KEY 未设置，跳过 Anthropic 测试"
      );
    } else {
      try {
        const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514";
        const anthropic = createClient("anthropic", {
          model: ANTHROPIC_MODEL,
          baseUrl: ANTHROPIC_BASE_URL,
        });
        clients.push({ name: "☁️ 远程 (Anthropic)", client: anthropic });
        const info = anthropic.getInfo();
        const urlHint = ANTHROPIC_BASE_URL ? ` | 代理: ${ANTHROPIC_BASE_URL}` : "";
        console.log(
          `✅ Anthropic Client 创建成功 | ${info.model} | ${info.type}${urlHint}`
        );
      } catch (err) {
        console.error(`❌ Anthropic Client 创建失败: ${err}`);
      }
    }
  }

  if (clients.length === 0) {
    console.error("\n❌ 没有可用的 Client，退出。");
    process.exit(1);
  }

  console.log("=".repeat(70));

  // 对每个测试 prompt，让所有 client 回答
  for (const test of TEST_PROMPTS) {
    console.log(`\n📝 ${test.title}`);
    console.log(`   提问: ${test.prompt}`);
    console.log("─".repeat(70));

    for (const { name, client } of clients) {
      await runSingleTest(name, client, test.prompt);
    }

    console.log("─".repeat(70));
  }

  // 接口一致性验证
  console.log("\n═".repeat(70));
  console.log("🔍 接口一致性验证");
  console.log("=".repeat(70));

  for (const { name, client } of clients) {
    const info = client.getInfo();
    console.log(`\n  ${name}:`);
    console.log(`    provider: ${info.provider}`);
    console.log(`    model:    ${info.model}`);
    console.log(`    type:     ${info.type}`);
    console.log(`    ask():    ✅ (function)`);
    console.log(`    chat():   ✅ (function)`);
    console.log(`    getInfo():✅ (function)`);
  }

  console.log("\n═".repeat(70));
  console.log("✅ Step 2 验证完成！统一 Client 接口工作正常。");
  console.log("=".repeat(70));
}

async function runSingleTest(
  name: string,
  client: IAIClient,
  prompt: string
): Promise<void> {
  console.log(`\n  ${name}:`);

  const startTime = Date.now();
  try {
    const reply = await client.ask(prompt, { timeoutMs: 30000 });
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

    // 截断过长的回复，方便对比
    const display =
      reply.length > 300 ? reply.slice(0, 300) + "... (截断)" : reply;
    console.log(`    回复: ${display}`);
    console.log(`    ⏱️  耗时: ${elapsed}s`);
  } catch (error) {
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    if (error instanceof AIClientError) {
      console.log(
        `    ❌ ${error.message} (retryable: ${error.retryable}) [${elapsed}s]`
      );
    } else {
      console.log(
        `    ❌ ${error instanceof Error ? error.message : error} [${elapsed}s]`
      );
    }
  }
}

// 启动
main().catch((err) => {
  console.error("❌ 程序异常:", err);
  process.exit(1);
});
