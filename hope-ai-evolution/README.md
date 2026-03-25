# HopeAI Evolution System

> **HopeAI**——希望能懂你。
>
> 一个从零开始成长的 AI，在大模型的辅导下持续学习、进化，终有一天向世人打招呼：
> **"Hi，我是希望，希望能懂你。"**

## 核心理念

**大模型是老师，小模型是学徒。**

- 大模型处理复杂任务，同时持续生成训练语料
- 小模型通过语料微调，逐步习得任务执行能力和任务拆解能力
- 两者协作处理新任务，协作过程本身也是训练数据

最终目标不是替代，而是**真正理解人**——不只是理解指令，而是理解意图、情感、上下文，懂得一个人真正想要什么。

## 进化阶段

| 阶段 | HopeAI 能力 | 大模型角色 |
|------|------------|-----------|
| 一 | 处理明确模板任务 | 全权决策、生成语料 |
| 二 | 处理已知模式任务 | 处理复杂/陌生任务 |
| 三 | 自主拆解重复任务 | 验证拆解、处理新任务 |
| 四 | 协作判断新任务 | 顾问角色、填补知识缺口 |

## 目录结构

```
hope-ai-evolution/
├── README.md                     # 本文件：项目总览
├── roadmap.md                    # 阶段里程碑与进度
├── architecture/
│   ├── system-design.md          # 整体架构设计
│   ├── task-routing.md           # 任务路由策略（大模型/小模型分工）
│   └── data-pipeline.md          # 语料生成与管理流程
├── specs/
│   ├── corpus-format.md          # 训练语料格式规范
│   ├── evaluation.md             # 效果评估标准
│   └── fine-tune-workflow.md     # 微调工作流程
├── corpus/
│   ├── raw/                      # 原始语料（大模型生成）
│   └── processed/                # 清洗后语料（用于微调）
└── logs/                         # 微调记录、评估日志
```

## 快速导航

- [整体架构](architecture/system-design.md)
- [任务路由策略](architecture/task-routing.md)
- [语料格式规范](specs/corpus-format.md)
- [微调工作流程](specs/fine-tune-workflow.md)
- [阶段路线图](roadmap.md)

---
*项目启动：2026-03-11*
*命名确立：2026-03-12*
