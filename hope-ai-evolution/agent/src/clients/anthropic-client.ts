/**
 * AnthropicClient - Anthropic Claude API 客户端
 *
 * 实现 IAIClient 接口，使用 @anthropic-ai/sdk 调用 Claude 模型。
 * API Key 从环境变量 ANTHROPIC_API_KEY 读取。
 */

import Anthropic from "@anthropic-ai/sdk";
import {
  type IAIClient,
  type Message,
  type AIClientOptions,
  type AIClientInfo,
  AIClientError,
} from "../types.js";

export class AnthropicClient implements IAIClient {
  private client: Anthropic;
  private model: string;

  /**
   * @param model   - 模型名称，默认 claude-sonnet-4-20250514
   * @param apiKey  - API Key，默认读取 ANTHROPIC_API_KEY 环境变量
   * @param baseUrl - 代理地址，默认读取 ANTHROPIC_BASE_URL 环境变量，
   *                  不设置则使用 Anthropic 官方地址
   */
  constructor(
    model: string = "claude-sonnet-4-20250514",
    apiKey?: string,
    baseUrl?: string
  ) {
    const key = apiKey || process.env.ANTHROPIC_API_KEY;
    if (!key) {
      throw new AIClientError(
        "缺少 ANTHROPIC_API_KEY。请设置环境变量或在构造函数中传入。",
        "anthropic",
        false
      );
    }

    const resolvedBaseUrl = baseUrl || process.env.ANTHROPIC_BASE_URL;

    this.client = new Anthropic({
      apiKey: key,
      ...(resolvedBaseUrl && { baseURL: resolvedBaseUrl }),
    });
    this.model = model;
  }

  async chat(messages: Message[], options?: AIClientOptions): Promise<string> {
    // Anthropic 的 system prompt 不在 messages 里，单独传
    // 同时过滤掉 messages 中的 system 消息
    const systemPrompt =
      options?.systemPrompt ||
      messages.find((m) => m.role === "system")?.content;
    const chatMessages = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      }));

    // Anthropic 要求 messages 不能为空，且第一条必须是 user
    if (chatMessages.length === 0) {
      throw new AIClientError(
        "消息列表为空（过滤 system 后无有效消息）",
        "anthropic",
        false
      );
    }

    try {
      const requestOptions: Anthropic.MessageCreateParamsNonStreaming = {
        model: this.model,
        max_tokens: options?.maxTokens ?? 1024,
        messages: chatMessages,
      };

      if (systemPrompt) {
        requestOptions.system = systemPrompt;
      }

      if (options?.temperature != null) {
        requestOptions.temperature = options.temperature;
      }

      // 超时控制
      const createOptions: { timeout?: number } = {};
      if (options?.timeoutMs) {
        createOptions.timeout = options.timeoutMs;
      }

      const response = await this.client.messages.create(requestOptions, createOptions);

      // 提取文本内容
      const textBlocks = response.content.filter(
        (block) => block.type === "text"
      );
      if (textBlocks.length === 0) {
        throw new AIClientError(
          "Anthropic 返回了空的文本内容",
          "anthropic",
          false
        );
      }

      return textBlocks.map((block) => block.text).join("\n");
    } catch (error) {
      if (error instanceof AIClientError) throw error;

      // Anthropic SDK 错误
      if (error instanceof Anthropic.APIError) {
        const retryable =
          error.status === 429 || // rate limit
          error.status === 500 || // server error
          error.status === 503; // overloaded
        throw new AIClientError(
          `Anthropic API 错误 (${error.status}): ${error.message}`,
          "anthropic",
          retryable,
          error
        );
      }

      // 超时
      if (error instanceof Anthropic.APIConnectionTimeoutError) {
        throw new AIClientError(
          `Anthropic 请求超时`,
          "anthropic",
          true,
          error
        );
      }

      throw new AIClientError(
        `Anthropic 未知错误: ${error instanceof Error ? error.message : String(error)}`,
        "anthropic",
        false,
        error instanceof Error ? error : undefined
      );
    }
  }

  async ask(prompt: string, options?: AIClientOptions): Promise<string> {
    return this.chat([{ role: "user", content: prompt }], options);
  }

  getInfo(): AIClientInfo {
    return {
      provider: "anthropic",
      model: this.model,
      type: "remote",
    };
  }
}
