/**
 * HopeAI - 统一类型定义
 *
 * IAIClient 接口：所有 AI Client 的统一抽象，
 * 调用方不需要关心背后是大模型还是小模型。
 */

/** 消息格式，兼容 Ollama 和 Anthropic */
export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

/** 统一调用选项 */
export interface AIClientOptions {
  /** 最大输出 token 数 */
  maxTokens?: number;
  /** 温度参数 (0-2) */
  temperature?: number;
  /** 系统提示词 */
  systemPrompt?: string;
  /** 超时（毫秒），超时后抛出 AIClientError */
  timeoutMs?: number;
}

/** Client 信息 */
export interface AIClientInfo {
  provider: "ollama" | "anthropic";
  model: string;
  type: "local" | "remote";
}

/** 统一 AI Client 接口 */
export interface IAIClient {
  /** 单轮对话 */
  ask(prompt: string, options?: AIClientOptions): Promise<string>;
  /** 多轮对话 */
  chat(messages: Message[], options?: AIClientOptions): Promise<string>;
  /** 获取 Client 信息 */
  getInfo(): AIClientInfo;
}

/** 统一错误类型 */
export class AIClientError extends Error {
  /** 出错的 provider */
  readonly provider: "ollama" | "anthropic";
  /** 是否可重试（网络超时等可重试，认证错误不可重试） */
  readonly retryable: boolean;
  /** 原始错误 */
  readonly cause?: Error;

  constructor(
    message: string,
    provider: "ollama" | "anthropic",
    retryable: boolean,
    cause?: Error
  ) {
    super(message);
    this.name = "AIClientError";
    this.provider = provider;
    this.retryable = retryable;
    this.cause = cause;
  }
}
