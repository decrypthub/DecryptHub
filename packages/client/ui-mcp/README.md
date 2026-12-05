---
description: "Skills and custom MCP tabs, an independent DecryptHub component entry, and read-only product information."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-mcp

English | [中文](README.zh.md)

The device editor provides an explicit status check and shows service liveness separately from the online app list and observation time. Cached observations are not a continuous monitoring guarantee.

The component editor shares its installation controls and progress rendering while retaining the browser and device wrappers and their distinct error presentation.

## Summary

"Skills & MCP" retains its two tabs for custom MCP and skills. The independent DecryptHub sidebar entry belongs to product extensions and lists WDH / ADH / IDH; device management is not repeated in Skills & MCP or the generic plugin settings. Component cards show observed status and open configuration dialogs. Imports report conflicts and unsupported transports before saving; connection edits use revision checks and credential references. "Import from DSH" copies conversations from a Harness home into this app, grouping them by their original workspace. It imports conversations only.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

<a id="use-this-package"></a>
## Use this package

The DecryptHub Web bundle mounts this plugin. In Skills & MCP, add a local command or Streamable HTTP server, import mcpServers JSON after review, or switch to Skills. In the separate DecryptHub product extension, open a WDH / ADH / IDH row to configure installation, browser kernel, or device connection. Browser downloads require explicit license consent.

DecryptHub also opens **Built-in instructions and plugin environment** in place. This read-only view shows instruction bodies, registration sources and global contribution states, plus Loader and agent-preset module descriptions, enablement and observed lifecycle phases. Refresh reads current authenticated Host data. Empty, loading and failed providers are distinct; a failed provider does not hide the other provider's result. The viewer has no configuration writer, editor, credential access or tool executor.

In a chat with WDH connected, open **Browser connected · Capture**. Selecting a recent request shows its response and the JavaScript initiator frames recorded by WDH. Refresh to see new requests or to recover an expired selection.

<a id="understand-the-implementation"></a>
## Understand the implementation

DSH MCP clients own connection lifetimes and Settings checks write revisions. Presentation uses observed facts. Cancellation, disposal and reconnect release the corresponding subscriptions or processes.

Desktop chat renders the proposed MCP configuration through the shared approval card. Add and connect answers the current request once, and Cancel leaves configuration untouched.

The UI registration in `src/client/index.ts` mounts `SkillsMcpPage` separately from `ProductMainPage`; only the latter mounts `ComponentsPage`. `InformationSource` reads the owner-only [built-in instruction endpoint](../../mcp/decrypthub-components/README.md) and the existing redacted [plugin inventory](../../host/plugin-inventory/README.md). It projects only module descriptions and lifecycle facts, not configuration, failure diagnostics or environment values. Disposal and Host replacement invalidate pending reads.

<a id="model-experience"></a>
## Model Experience

Indirectly, through MCP configuration and component choices that change connected tools.

#### KV Cache effect

Indirectly, reconnecting may change tool definitions.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- SSE imports are reported as unsupported. Conflicting names must be resolved before importing.
- The Harness import copies conversations only: tasks, model keys and plugins are intentionally not imported, and the skills catalog resolves from the newest conversation, so a home without conversations shows an explanatory empty state.
- MCP negotiation does not verify a connected Android or iOS target.
- The information page is a Host snapshot, not any conversation's final prompt. It shows the three built-in global instruction templates before variable interpolation; it omits memory, the editable role and dynamic runtime contexts. An active plugin fiber is not evidence that a device is connected, and unmounted or conditional preset rows are not reported as active.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Maintenance context</summary>

Keep the user’s running installation fixed; validate with isolated application data.

</details>
