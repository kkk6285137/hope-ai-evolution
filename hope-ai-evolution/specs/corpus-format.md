# 训练语料格式规范

> 语料质量决定微调效果。大模型生成语料时必须遵循本规范。

## 核心原则

**记录决策过程，不只是记录结果。**

小模型需要学习的不只是「做了什么」，更是「为什么这样做」「为什么这样拆解」。

## 语料类型

### 1. 任务执行语料
用于训练小模型执行具体任务。

```json
{
  "type": "task_execution",
  "input": "用户的原始请求",
  "context": {
    "project": "相关项目/业务背景",
    "user_habits": "用户偏好或习惯（如有）"
  },
  "output": "正确的执行结果",
  "explanation": "为什么这样做（简短说明）",
  "tags": ["任务类型标签"],
  "difficulty": "simple/medium/complex",
  "source": "large_model"
}
```

### 2. 任务路由语料
用于训练小模型学会任务拆解与分工判断。

```json
{
  "type": "task_routing",
  "input": "用户的原始请求",
  "decomposition": [
    {
      "subtask": "子任务描述",
      "assignee": "small_model/large_model",
      "reason": "分配给该执行者的原因"
    }
  ],
  "routing_principle": "本次路由的核心判断依据",
  "pattern_name": "如果是已知模式，给它命名",
  "tags": ["路由类型标签"],
  "source": "large_model"
}
```

### 3. 失败修正语料
用于填补小模型的知识缺口，来自路由失败后的补救。

```json
{
  "type": "failure_correction",
  "input": "原始任务",
  "small_model_output": "小模型的错误输出",
  "correct_output": "正确输出",
  "failure_analysis": {
    "reason": "knowledge_gap/reasoning_error/context_misunderstanding",
    "detail": "具体失败原因"
  },
  "lesson": "小模型下次遇到类似情况应该怎么做",
  "source": "large_model_correction"
}
```

### 4. 协作过程语料
用于训练小模型的多轮协作能力（阶段四）。

```json
{
  "type": "collaboration",
  "input": "新型任务",
  "small_model_initial_analysis": {
    "can_handle_parts": ["能处理的部分"],
    "uncertain_parts": ["不确定的部分"],
    "cannot_handle_parts": ["不能处理的部分"]
  },
  "large_model_adjustment": "大模型的审核意见和调整",
  "final_routing": "最终分工方案",
  "execution_log": "执行过程摘要",
  "lesson": "这类新任务的处理经验总结",
  "source": "collaboration"
}
```

## 语料质量标准

| 标准 | 要求 |
|------|------|
| 完整性 | 必须包含 input、output/lesson、source |
| 可解释性 | 必须有决策原因，不能只有结果 |
| 原子性 | 每条语料聚焦一个知识点 |
| 准确性 | 大模型生成后需自我验证 |
| 多样性 | 同类任务需要多种表达方式 |

## 文件存储规范

### 文件命名规则

语料文件按**内容主题**分三类前缀，每类独立积累：

| 前缀 | 语料主题 | 说明 |
|------|---------|------|
| `hope_*` | HopeAI 自身认知 | 项目架构、设计理念、进化目标、系统规则、决策依据等——让 HopeAI 了解自己是谁、在做什么 |
| `project_*` | 用户项目认知 | 用户创建或管理的外部项目（业务逻辑、结构、上下文）——让 HopeAI 了解它在帮用户做什么 |
| `user_*` | 用户个人认知 | 使用者的习惯、偏好、思维方式、表达风格、价值观——让 HopeAI 真正懂得它在服务谁 |

### 文件路径格式

```
corpus/raw/hope_YYYY-MM-DD.jsonl      # HopeAI 自身认知语料
corpus/raw/project_YYYY-MM-DD.jsonl   # 用户项目认知语料
corpus/raw/user_YYYY-MM-DD.jsonl      # 用户个人认知语料
```

> 同一天可以同时存在三类文件，互不干扰。

### 积累优先级

**当前阶段（Phase 1）优先积累顺序：**

1. `hope_*` — 最优先。HopeAI 首先要理解自己。
2. `project_*` — 其次。理解正在参与的项目上下文。
3. `user_*` — 持续积累。理解人是长期任务，从每次对话中提炼。

> 未来 HopeAI 具备服务外部用户的能力后，`user_*` 的权重将大幅提升——懂得一个人，才能真正帮到一个人。

### 语料生成触发规则

| 类型 | 触发时机 |
|------|---------|
| `hope_*` | HopeAI 项目有架构变更、规则更新、重要设计决策时 |
| `project_*` | 某个外部项目有新进展、新理解、新决策时（文件名含项目名，如 `project_hopeai_YYYY-MM-DD.jsonl`） |
| `user_*` | **每次对话结束后主动提炼**，捕捉用户习惯、偏好、思维方式、表达风格等 |

### 旧格式迁移说明

- 已有的 `YYYY-MM-DD.jsonl` 文件保留，按内容归类后逐步迁移至新命名格式
- 处理后语料统一存入 `corpus/processed/`，按相同前缀归类
- 每条语料一行（JSONL 格式）

---
*最后更新：2026-03-12*
