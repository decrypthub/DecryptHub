---
description: "Navigate DecryptHub's desktop bootstrap, Host, client, product plugins, and persistence owners."
---

# Desktop implementation map

English | [中文](desktop-agent.zh.md)

## Summary

Use this reference to choose the layer that owns a desktop change before opening implementation files. It maps the current source organization, not the health or installed version of a running application. Return to the [task index](README.md) for feature-specific document and test owners.

## Table of Contents

- [Composition](#composition)
- [Cross-layer lookup paths](#lookup-paths)
- [Data and configuration owners](#data-owners)
- [Change placement and verification](#change-placement)

<a id="composition"></a>
## Composition

The product bootstrap applies DecryptHub identity before importing the shared Electron main process. The desktop shell hosts the Web client and manages a Host subprocess; Harness capabilities and product additions are composed through plugins. The [desktop reference](../apps/desktop/README.md) owns process, authentication, window, and packaging details; the [Harness architecture](architecture.md) owns plugin composition and execution.

```text
apps/desktop/src/decrypthub-main.ts
  -> product-identity.ts -> main.ts
  -> host-process.ts -> Harness profile / Host services
  -> apps/web + packages/client
       -> ui-chat / ui-workspace
       -> ui-decrypthub-settings / ui-mcp
Host product services: product-memory / product-persona
MCP product services: decrypthub-components / decrypthub-integrations
```

The arrows summarize composition, not a complete import or request graph. Consult the generated [module graph](module-graph.md) for dependencies and [event relationships](event-producer-consumer.md) for producers and consumers.

<a id="lookup-paths"></a>
## Cross-layer lookup paths

Start at the visible symptom's owner and follow only the relevant connection.

| Concern | Source path | Detailed owner |
|---|---|---|
| Product name, data roots, initial environment | [decrypthub-main.ts](../apps/desktop/src/decrypthub-main.ts) → [applyProductIdentity](../apps/desktop/src/product-identity.ts) → [main.ts](../apps/desktop/src/main.ts) | [Desktop reference](../apps/desktop/README.md) |
| Host startup, failure, shutdown | [DesktopBackendController](../apps/desktop/src/backend-controller.ts) and [host-process.ts](../apps/desktop/src/host-process.ts) | [Desktop diagnostics](../apps/desktop/docs/diagnostics/README.md) |
| Product plugin composition | [Product profile patch](../packages/bundle/web-app/cordis.decrypthub.patch.yml), [memory bundle](../packages/bundle/memory-bundle/cordis.patch.yml), [MCP bundle](../packages/bundle/mcp-bundle/cordis.patch.yml) | [Web bundle](../packages/bundle/web-app/README.md), [memory bundle](../packages/bundle/memory-bundle/README.md), [MCP bundle](../packages/bundle/mcp-bundle/README.md) |
| Memory and persona navigation | [UI registration](../packages/client/ui-decrypthub-settings/src/client/index.ts) → [MemoryPersonaPage](../packages/client/ui-decrypthub-settings/src/client/MemoryPersonaPage.tsx) | [Management UI](../packages/client/ui-decrypthub-settings/README.md), [memory](../packages/host/product-memory/README.md), [personas](../packages/host/product-persona/README.md) |
| Skills and custom MCP | [UI registration](../packages/client/ui-mcp/src/client/index.ts) → [SkillsMcpPage](../packages/client/ui-mcp/src/client/SkillsMcpPage.tsx) → [integrations](../packages/mcp/decrypthub-integrations/) | [MCP UI](../packages/client/ui-mcp/README.md), [integrations](../packages/mcp/decrypthub-integrations/README.md) |
| Independent DecryptHub entry and read-only information | [UI registration](../packages/client/ui-mcp/src/client/index.ts) → [ProductPage](../packages/client/ui-mcp/src/client/ProductPage.tsx) → [component manager](../packages/mcp/decrypthub-components/) / [plugin inventory](../packages/host/plugin-inventory/) | [Product UI](../packages/client/ui-mcp/README.md), [component manager](../packages/mcp/decrypthub-components/README.md) |
| Conversation execution | [Chat UI](../packages/client/ui-chat/) → [Host packages](../packages/host/) → [Agent API](../packages/core/agent/) / [loop](../packages/core/agent-loop/) | [Agent lifecycle](agent-lifecycle.md), [tool pipeline](tool-execution-pipeline.md) |

<a id="data-owners"></a>
## Data and configuration owners

Resolve the running instance's actual configuration before inspecting user data. Source defaults do not establish which installation or overrides the user is running. Never copy credentials or real session contents into documentation.

| Question | Authority |
|---|---|
| Which application identity and default home are selected? | [product-identity.ts](../apps/desktop/src/product-identity.ts), especially `PRODUCT_DATA_DIRECTORY` and `applyProductIdentity` |
| Which desktop-local settings are persisted? | [settings-file.ts](../apps/desktop/src/settings-file.ts), [desktop settings reference](../apps/desktop/README.md#local-desktop-settings) |
| How are plugins and profile overrides composed? | [Architecture](architecture.md), [configuration catalog](config-catalog.md) |
| Which records are session data rather than ordinary storage? | [Persistence catalog](persistence-catalog.md), [session packages](../packages/session/README.md), [storage packages](../packages/storage/README.md) |
| How are model secrets stored and resolved? | [Credential packages](../packages/credentials/README.md) |
| Where is component validation and installation implemented? | [Component manager](../packages/mcp/decrypthub-components/README.md), [manifest validation](../packages/mcp/decrypthub-components/src/files.ts) |

<a id="change-placement"></a>
## Change placement and verification

Place native window, IPC, and process work in the desktop owner; client interaction in its `ui-*` owner; product services in their existing plugins. Use documented Harness extension points rather than adding a second Agent loop or persistence mechanism. [Product decisions](../PRODUCT-DESIGN.zh.md) and [upstream changes](../UPSTREAM-CHANGES.zh.md) own product obligations and synchronization constraints.

Use the [task index](README.md#task-map) to select related tests. Static source navigation does not verify native windows, provider connectivity, device state, or installed-package updates; those require the owning [testing procedure](testing.md) and the relevant environment. Follow the [maintenance workflow](cookbook/documentation-first.md) after changing a connection or responsibility described here.
