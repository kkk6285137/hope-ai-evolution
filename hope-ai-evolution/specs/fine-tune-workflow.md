# 微调工作流程

## 概述

本文档描述从语料积累到模型更新的完整微调流程。

## 触发条件

| 阶段 | 触发阈值 | 说明 |
|------|---------|------|
| 阶段一首次微调 | 100 条任务执行语料 | 建立基础能力 |
| 后续定期微调 | 每新增 50 条 或 每 2 周 | 持续迭代 |
| 失败修正微调 | 同类失败 ≥ 5 次 | 专项修复 |

## 微调流程

### Step 1：语料准备

```bash
# 检查原始语料数量
wc -l corpus/raw/*.jsonl

# 运行清洗脚本（去重、格式校验、质量过滤）
python scripts/prepare_corpus.py \
  --input corpus/raw/ \
  --output corpus/processed/ \
  --min_quality 0.7
```

清洗规则：
- 去除重复条目（输入相似度 > 90%）
- 过滤缺少 explanation/lesson 字段的条目
- 验证 JSON 格式合法性

### Step 2：格式转换

将 JSONL 格式转换为微调框架所需格式（Alpaca / ShareGPT）：

```python
# Alpaca 格式示例（任务执行语料）
{
  "instruction": "用户的请求",
  "input": "上下文信息（项目背景、用户习惯等）",
  "output": "正确的执行结果\n\n【决策说明】为什么这样做..."
}

# ShareGPT 格式示例（多轮协作语料）
{
  "conversations": [
    {"from": "human", "value": "用户请求"},
    {"from": "assistant", "value": "小模型初步分析..."},
    {"from": "human", "value": "大模型审核意见..."},
    {"from": "assistant", "value": "最终执行结果..."}
  ]
}
```

### Step 3：QLoRA 微调

**环境要求：**
- GPU：RTX 4070 (12GB) 或以上
- CUDA：12.0+
- Python：3.10+
- unsloth：最新版

**启动微调：**

```python
from unsloth import FastLanguageModel

model, tokenizer = FastLanguageModel.from_pretrained(
    model_name="Qwen/Qwen2.5-Coder-7B-Instruct",
    max_seq_length=2048,
    load_in_4bit=True,  # QLoRA
)

model = FastLanguageModel.get_peft_model(
    model,
    r=16,               # LoRA rank
    lora_alpha=16,
    target_modules=["q_proj", "v_proj"],
    lora_dropout=0,
    bias="none",
)

# 训练参数（12GB显存参考值）
trainer = SFTTrainer(
    model=model,
    train_dataset=dataset,
    per_device_train_batch_size=2,
    gradient_accumulation_steps=4,
    num_train_epochs=3,
    learning_rate=2e-4,
)
trainer.train()
```

**预估训练时间（RTX 4070）：**
- 100 条语料：约 15-30 分钟
- 500 条语料：约 1-2 小时

### Step 4：导出模型

```bash
# 导出为 GGUF 格式（用于 Ollama 部署）
python scripts/export_gguf.py \
  --model outputs/checkpoint-latest \
  --output models/qwen-coder-7b-local-v{version}.gguf \
  --quantize q4_k_m
```

### Step 5：评估

在测试集上评估新模型，与上一版本对比：

| 评估维度 | 指标 | 通过标准 |
|---------|------|---------|
| 已知任务通过率 | % | ≥ 上一版本 |
| 路由准确率 | % | ≥ 上一版本 |
| 响应速度 | tokens/s | 不低于上一版本 10% |
| 新任务泛化 | 人工评估 | 主观判断有提升 |

### Step 6：部署上线

```bash
# 创建 Ollama Modelfile
cat > Modelfile << EOF
FROM ./models/qwen-coder-7b-local-v{version}.gguf
SYSTEM "你是一个本地AI助手，专注于处理本地项目任务..."
EOF

# 导入并测试
ollama create local-coder-v{version} -f Modelfile
ollama run local-coder-v{version} "测试一条已知任务"
```

## 版本管理

```
models/
├── qwen-coder-7b-local-v1.gguf    # 初版
├── qwen-coder-7b-local-v2.gguf    # 第二次微调
└── current -> v2                  # 软链接指向当前版本
```

每次微调记录存入 `logs/finetune-YYYY-MM-DD.md`，包含：
- 语料数量和来源
- 训练参数
- 评估结果
- 是否上线

---
*最后更新：2026-03-11*
