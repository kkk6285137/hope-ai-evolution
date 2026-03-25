/**
 * AI Client 工厂函数
 *
 * 统一入口：根据 provider 创建对应的 Client 实例。
 * 调用方只依赖 IAIClient 接口，不关心底层实现。
 */

import { type IAIClient, AIClientError } from "./types.js";
import { OllamaClient } from "./clients/ollama-client.js";
import { AnthropicClient } from "./clients/anthropic-client.js";

export interface CreateClientConfig {
  /** Ollama 服务地址（默认 http://localhost:11434）
   *  Anthropic 代理地址（默认读取 ANTHROPIC_BASE_URL 环境变量）
   */
  baseUrl?: string;
  /** 模型名称（各 provider 有各自的默认值） */
  model?: string;
  /** API Key（Anthropic 需要，Ollama 不需要） */
  apiKey?: string;
}

/**
 * 创建 AI Client
 *
 * @example
 * ```ts
 * const local = createClient("ollama");
 * const remote = createClient("anthropic", { apiKey: "sk-..." });
 *
 * // 接口完全一致
 * const reply = await local.ask("你好");
 * ```
 */
export function createClient(
  provider: "ollama" | "anthropic",
  config?: CreateClientConfig
): IAIClient {
  switch (provider) {
    case "ollama":
      return new OllamaClient(config?.baseUrl, config?.model);
    case "anthropic":
      return new AnthropicClient(config?.model, config?.apiKey, config?.baseUrl);
    default:
      throw new AIClientError(
        `不支持的 provider: ${provider}`,
        provider as "ollama",
        false
      );
  }
}

// 重新导出类型，方便外部直接从 ai-client 导入
export { type IAIClient, type Message, type AIClientOptions, type AIClientInfo, AIClientError } from "./types.js";
export { OllamaClient } from "./clients/ollama-client.js";
export { AnthropicClient } from "./clients/anthropic-client.js";
