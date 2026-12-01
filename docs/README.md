---
description: "Find the owning documentation, implementation, and verification entry for a DecryptHub desktop task."
---

# DecryptHub desktop documentation

English | [中文](README.zh.md)

## Summary

Start every desktop lookup or code change here. Choose one task row, read its owning document, then inspect the linked implementation and tests. This reference connects existing documents; it does not replace their detailed contracts.

## Table of Contents

- [Reading path](#reading-path)
- [Task map](#task-map)
- [Architecture and implementation references](#references)
- [Documentation ownership](#ownership)

<a id="reading-path"></a>
## Reading path

Read this index and normally one to three related documents, not the entire library. For a first desktop task, read the [desktop implementation map](desktop-agent.md); changes under `packages/` also require the [Harness architecture](architecture.md) and the owning package instructions. Use the [documentation-first workflow](cookbook/documentation-first.md) before editing and before delivery.

<a id="task-map"></a>
## Task map

Each row names a starting point, not every transitive dependency. Test links identify verification owners, not results already observed for the current checkout. Follow [testing policy](testing.md) when selecting the smallest relevant checks.

| Task | Read first | Implementation entry | Verification owner |
|---|---|---|---|
| Startup, application identity, data roots | [Desktop](../apps/desktop/README.md) | [Bootstrap](../apps/desktop/src/decrypthub-main.ts), [identity](../apps/desktop/src/product-identity.ts) | [Identity tests](../apps/desktop/tests/product-identity.spec.ts), [backend tests](../apps/desktop/tests/backend-controller.spec.ts) |
| Native windows, IPC, recovery | [Desktop diagnostics](../apps/desktop/docs/diagnostics/README.md) | [Main process](../apps/desktop/src/main.ts), [preload](../apps/desktop/src/preload-app.ts) | [Desktop tests](../apps/desktop/tests/) |
| Conversation, composer, message rendering | [Chat UI](../packages/client/ui-chat/README.md) | [Chat client](../packages/client/ui-chat/src/client/) | [Chat tests](../packages/client/ui-chat/tests/) |
| Projects, sessions, workspace navigation | [Workspace UI](../packages/client/ui-workspace/README.md) | [Workspace client](../packages/client/ui-workspace/src/client/) | [Workspace tests](../packages/client/ui-workspace/tests/) |
| Memory and personas | [Management UI](../packages/client/ui-decrypthub-settings/README.md), [memory service](../packages/host/product-memory/README.md) | [MemoryPersonaPage](../packages/client/ui-decrypthub-settings/src/client/MemoryPersonaPage.tsx), [persona service](../packages/host/product-persona/) | [Management UI tests](../packages/client/ui-decrypthub-settings/tests/) |
| Skills and custom MCP | [MCP UI](../packages/client/ui-mcp/README.md), [integrations](../packages/mcp/decrypthub-integrations/README.md) | [SkillsMcpPage](../packages/client/ui-mcp/src/client/SkillsMcpPage.tsx), [custom MCP](../packages/mcp/decrypthub-integrations/src/custom-mcp.ts) | [UI tests](../packages/client/ui-mcp/tests/), [integration tests](../packages/mcp/decrypthub-integrations/tests/) |
| DecryptHub product extension and WDH / ADH / IDH | [Product UI](../packages/client/ui-mcp/README.md), [component manager](../packages/mcp/decrypthub-components/README.md) | [Independent product page](../packages/client/ui-mcp/src/client/ProductPage.tsx), [component service](../packages/mcp/decrypthub-components/src/index.ts) | [UI tests](../packages/client/ui-mcp/tests/), [component tests](../packages/mcp/decrypthub-components/tests/) |
| Component MCP probe imports and dependency audit | [Probe imports](../packages/mcp/decrypthub-components/README.md#mcp-probe-imports) | [Tool probe](../packages/mcp/decrypthub-components/src/tool-probe.ts), [dependency audit](../scripts/verify-package-dependencies.ts) | [Stdio probe tests](../packages/mcp/decrypthub-components/tests/tool-probe.spec.ts) |
| Read-only built-in instructions and plugin environment | [Product UI](../packages/client/ui-mcp/README.md) | [ProductPage](../packages/client/ui-mcp/src/client/ProductPage.tsx), [read-only source](../packages/client/ui-mcp/src/client/information-source.ts) | [Information UI tests](../packages/client/ui-mcp/tests/information.client.spec.tsx), [instruction tests](../packages/mcp/decrypthub-components/tests/information.spec.ts) |
| Model providers and inference | [LLM packages](../packages/llm/README.md), [streaming types](subsystems/llm-streaming.md) | [Provider packages](../packages/llm/) | [Testing policy](testing.md) |
| Agent execution and tool calls | [Agent lifecycle](agent-lifecycle.md), [tool pipeline](tool-execution-pipeline.md) | [Agent loop](../packages/core/agent-loop/), [core packages](../packages/core/) | [Testing policy](testing.md) |
| Session persistence and recovery | [Session packages](../packages/session/README.md), [persistence catalog](persistence-catalog.md) | [Session implementations](../packages/session/) | [Persistence review](cookbook/reviewing-persistence-type-changes.md) |
| Settings, credentials, configuration | [Settings](../packages/settings/README.md), [credentials](../packages/credentials/README.md) | [Settings packages](../packages/settings/), [credential packages](../packages/credentials/) | [Testing policy](testing.md) |
| Packaging, updates, upstream synchronization | [Desktop](../apps/desktop/README.md), [upstream changes](../UPSTREAM-CHANGES.zh.md) | [Packaging scripts](../apps/desktop/scripts/), [update coordinator](../apps/desktop/src/update-coordinator.ts) | [Update tests](../apps/desktop/tests/update-coordinator.spec.ts), [desktop test guide](../apps/desktop/tests/README.md) |

<a id="references"></a>
## Architecture and implementation references

Use these references only when the task needs their level of detail.

| Question | Owning reference |
|---|---|
| How do the desktop shell, Host, UI, and product plugins connect? | [Desktop implementation map](desktop-agent.md) |
| How are plugins composed and a turn executed? | [Architecture](architecture.md), [Cordis primer](cordis-primer.md) |
| Which package owns a capability? | [Package map](../packages/README.md), [generated module graph](module-graph.md) |
| Where are exact types and extension points? | [Subsystem index](subsystems/README.md), [capability relationships](capability-seams.md) |
| Which events, tools, settings, and stored records exist? | [Event relationships](event-producer-consumer.md), [tools](tool-catalog.md), [configuration](config-catalog.md), [persistence](persistence-catalog.md) |
| How do I develop, test, and review safely? | [Development](development.md), [testing](testing.md), [defensive patterns](defensive-patterns/README.md) |
| Which product decisions must be preserved? | [Product decisions](../PRODUCT-DESIGN.zh.md), [upstream changes](../UPSTREAM-CHANGES.zh.md) |

<a id="ownership"></a>
## Documentation ownership

This index owns task routing. The desktop map owns cross-layer source navigation; package READMEs own package behavior; subsystem references own types; generated catalogs own inventories. Update the lowest owning document with the code, and update this index only when a route or responsibility changes. Add a new topic by following the [maintenance template](cookbook/documentation-first.md#maintenance-template), not by duplicating an existing reference.

Docs guide retrieval; current source and observed checks establish implementation facts. When a referenced path or claim is stale, inspect the bounded owner and repair its document in the same task. Preserve unresolved product decisions explicitly rather than declaring a conflicting implementation correct.
