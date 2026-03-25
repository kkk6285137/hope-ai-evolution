/**
 * OllamaClient - 本地 Ollama API 客户端
 *
 * 实现 IAIClient 接口，封装对 Ollama REST API 的调用。
 * 默认连接 http://localhost:11434，使用 qwen2.5-coder:7b 模型。
 */

import {
  type IAIClient,
  type Message,
  type AIClientOptions,
  type AIClientInfo,
  AIClientError,
} from "../types.js";

/** Ollama /api/chat 响应体 */
interface OllamaChatResponse {
  model: string;
  message: { role: string; content: string };
  done: boolean;
  total_duration?: number;
  eval_count?: number;
}

export class OllamaClient implements IAIClient {
  private baseUrl: string;
  private model: string;

  constructor(
    baseUrl: string = "http://localhost:11434",
    model: string = "qwen2.5-coder:7b"
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.model = model;
  }

  async chat(messages: Message[], options?: AIClientOptions): Promise<string> {
    const url = `${this.baseUrl}/api/chat`;

    // 如果有 systemPrompt，插入到消息列表最前面
    const finalMessages = options?.systemPrompt
      ? [
          { role: "system" as const, content: options.systemPrompt },
          ...messages,
        ]
      : messages;

    const body = {
      model: this.model,
      messages: finalMessages,
      stream: false,
      options: {
        ...(options?.maxTokens != null && { num_predict: options.maxTokens }),
        ...(options?.temperature != null && {
          temperature: options.temperature,
        }),
      },
    };

    try {
      const fetchOptions: RequestInit = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      };

      // 超时控制
      if (options?.timeoutMs) {
        fetchOptions.signal = AbortSignal.timeout(options.timeoutMs);
      }

      const res = await fetch(url, fetchOptions);

      if (!res.ok) {
        const errorText = await res.text();
        throw new AIClientError(
          `Ollama API 错误 (${res.status}): ${errorText}`,
          "ollama",
          res.status >= 500 // 5xx 可重试
        );
      }

      const data = (await res.json()) as OllamaChatResponse;
      return data.message.content;
    } catch (error) {
      if (error instanceof AIClientError) throw error;

      // 超时
      if (error instanceof DOMException && error.name === "TimeoutError") {
        throw new AIClientError(
          `Ollama 请求超时 (${options?.timeoutMs}ms)`,
          "ollama",
          true,
          error
        );
      }

      // 连接失败
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new AIClientError(
          `无法连接到 Ollama (${url})。请确认 Ollama 已启动。`,
          "ollama",
          true,
          error as Error
        );
      }

      throw new AIClientError(
        `Ollama 未知错误: ${error instanceof Error ? error.message : String(error)}`,
        "ollama",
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
      provider: "ollama",
      model: this.model,
      type: "local",
    };
  }
}
