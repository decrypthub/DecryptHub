---
description: "先通过文档定位桌面端改动，再同步责任文档，并验证更新后的导航。"
---

# 文档优先开发

[English](documentation-first.md) | 中文

## 概述

本贡献者教程把桌面端需求从文档入口推进到已验证、文档同步的改动。前提是阅读仓库指令并有明确任务，不要求通读所有文档或跑遍所有测试。

## 目录

- [查改代码之前](#before-code)
- [修改之后](#after-change)
- [维护模板](#maintenance-template)
- [验证与交付](#verification)

<a id="before-code"></a>
## 查改代码之前

1. 先读[任务索引](../README.zh.md)，选对应行，再读责任文档和更具体的 `AGENTS.md`。通常只读一至三篇相关文档，需要更深细节时才继续沿链接阅读。
2. 确定责任层、实现入口、需求影响的依赖与测试归属。跨层工作看[桌面地图](../desktop-agent.zh.md)，修改包之前读[架构](../architecture.zh.md)。
3. 检查当前工作区状态，并在这些入口核对实际符号。保护已有未提交工作。文档用于缩小检查范围，不替代对当前代码的核对。
4. 索引没有该主题或路径已过期时，先只搜索最可能的责任目录，确实找不到再扩大范围。交付前把可复用的定位路径补进索引或责任文档，不让下个 Agent 重复摸索。

<a id="after-change"></a>
## 修改之后

与实现一起更新拥有该事实的最小责任文档。不要把按时间记录的任务报告追加进长期参考文档。

| 变化的事实 | 更新位置 |
|---|---|
| 包行为、配置、失败条件、限制 | 责任包 README 和受影响的 JSDoc |
| 跨层连接、源码职责 | [桌面地图](../desktop-agent.zh.md) |
| 新功能入口、源码或文档搬迁、归属变化 | [任务索引](../README.zh.md)及受影响的入链 |
| 公开类型、持久化语义 | 对应[子系统参考](../subsystems/README.zh.md)与必要的[持久化审查](reviewing-persistence-type-changes.zh.md) |
| 生成清单 | 权威源码与生成结果；不手改生成的英文目录 |
| 长期产品决策 | 按既有[文档标准](../AGENTS.md)维护责任决策文档 |

一个事实只维护一处，上层页面只放链接。按[双语流程](../i18n/README.zh.md)同步中英对应文档并重录配对。如果行为、路径、配置和职责均未变化，不制造文档差异：交付时说明核对过的具体责任文档，以及它仍然准确的原因。

<a id="maintenance-template"></a>
## 维护模板

新增实现主题先复用最近的包 README 或参考文档。确实没有责任文档时，按下列章节创建聚焦的参考页，从任务索引链接，并保持双语结构一致。模板中填写实际名称和观察到的证据，不写假设中的实现。

```text
Subject and scope
  User-visible behavior; included and excluded responsibilities.
Entry and dependencies
  Entry file/symbol; caller -> owner -> consumer; links to related owners.
Configuration and data
  Public settings; persistence owner; lifecycle and failure guarantees.
Verification
  Relevant test/command; required environment; observable pass/fail signal.
Limitations and further reading
  Current restrictions; unresolved decisions; deeper authoritative links.
```

<a id="verification"></a>
## 验证与交付

先执行通过[任务索引](../README.zh.md#task-map)选出的定向行为检查。文档变化执行 `pnpm run test:docs`，完整文档验证按[文档写作流程](../../.agents/skills/dsh-doc-writing/SKILL.md)执行。`git diff --check` 检查空白问题；链接可用或文档检查绿灯都不能证明产品行为可用。局部改动不默认跑全量产品测试。

确认文档链接有效、源码符号仍存在、行为描述与实际结果一致。源码与实现参考不符时修正参考；源码与尚未裁决的产品决策冲突时，明确报告冲突，不静默改写决策。缺少环境前提属于具名的验证限制，不算行为测试成功。

交付时列明使用的索引、实现及文档改动、实际检查结果与剩余限制。无需修改文档时，指出已核对的参考文档和具体原因。实现已改但受影响的文档或导航仍然过期，不算交付完成。
