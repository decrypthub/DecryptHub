# DecryptHub product design

English | [中文](PRODUCT-DESIGN.zh.md)

DecryptHub is an independent product fork of DeepSeek Harness. Importing compatible DSH plugins and configuration is a product requirement, alongside global memory, custom MCP, official MCP, and the analysis workbench. DSH owns sessions and execution; DecryptHub owns features, navigation, and interaction. The existing design sources are the old Tauri documents `ui-system.md`, `workspace-tabs.md`, `component-architecture.md`, and `plugins.md` in the separate `DecryptHub-Desktop` checkout, outside this repository. The old Tauri source and user data remain in their original directories.

## Product and compatibility principles

The product reuses DSH's mature execution, session, and interaction mechanisms. DecryptHub features connect to those same services through product modules or plugins. Existing designs must remain requirements when upstream lacks a corresponding page, migration is incomplete, or adaptation needs additional work. Record migration gaps explicitly and verify migrated features against their established responsibilities.

Upstream mechanisms come first. A product change mounts a plugin row, registers on a documented extension point, or supplies configuration; it does not copy or edit an upstream package when an extension point already carries the behavior. Where a product requirement genuinely needs code inside an upstream file, keep the addition to a registration call, record the reason and retirement condition in [the upstream change record](UPSTREAM-CHANGES.md), and treat the file as a sync conflict site. Product packages reach the model and the user through the same mechanisms as upstream ones, so `pnpm run verify-product-use` applies to them unchanged.

DSH plugin and configuration import must identify the source and compatible version, list importable items, mapped settings, and incompatible items, and resolve naming conflicts with existing DecryptHub configuration. Imports create DecryptHub-owned configuration without modifying the source DSH installation or data directory, silently discarding settings, or replacing DecryptHub's product composition wholesale. Ordinary plugin installation and cross-product import require separate acceptance.

The model page retains the DSH provider catalog and offers three API formats for custom channels; imported DSH plugins retain their compatible configuration capabilities. Built-in product features, DecryptHub official MCP, and third-party DSH plugins are managed separately. Users should not have to find plugins manually to recover the memory and management pages the product is expected to provide. Upstream synchronization preserves these product decisions.

## Product choices

| Area | Product decision | Current integration |
|---|---|---|
| Appearance | Tomato accent, system fonts, compact workbench; darker red primary buttons with white text | Public theme overrides in both palettes; the home headline is “Start a task” |
| Projects and sessions | Projects at left, conversation at center, session-owned work tabs at right | DSH workspaces, sessions, and right tabs; retain files, documents, terminals, and deliverables |
| Input and execution | IME composition, messages during execution, queue, cancellation, scrolling, approval, subagent navigation | Reuse the corresponding DSH components and Host services |
| DSH plugin and configuration import | Preserve plugin identity, version, and compatible configuration; show mappings, incompatible items, and naming conflicts | A settings import flow copies Harness conversations read-only, skipping existing and encoding-incompatible sessions; plugin and configuration import still await migration |
| Global memory and skills | Global content across projects, isolated project and session content; viewing, scope-aware management, and deletion | The default-on memory bundle ships model-facing memory write, list, and delete tools with `user` and `project` scopes plus the settings memory catalog with search, scope filters, editing, and deletion; session-scoped memory still awaits migration |
| Built-in instructions and plugin environment | Read-only bodies, sources and actual contribution or lifecycle states; no independent session-memory scope or editing | The independent DecryptHub entry opens global built-in templates and Loader/preset module information; empty and failed reads remain visible, without runtime contexts or secret environment values. This is not a conversation's final prompt or native-window acceptance |
| API channels | Retain the DSH official DeepSeek API adapter and provider catalog; custom channels offer three API formats, the upstream provider form and protocol fields | Existing provider catalog, custom-channel forms, validation, credentials, and revision checks |
| Reasoning | Harness model menu: model row and effort submenu, with level names from the selected model | Default `menu` presentation; no product reasoning slider |
| Agent mode | Retain manual preset selection, the model-menu team switch, and Agent delegation | DSH preset entry enabled; the team switch stays in the model menu, with team and subagent activity retained |
| Custom MCP | Server configuration, configuration import, enablement, reconnection, tools, and actual connection state | Implemented in `ui-mcp`: revision-checked forms, reviewed JSON imports, enablement, reconnect, tool inspection and live state |
| Official MCP and components | Product extensions → DecryptHub → WDH / ADH / IDH, separate from Skills & MCP and its two tabs; distinct installation, connection and target state | `ui-mcp` registers a separate DecryptHub panel over `decrypthub-components`, without duplicating device entries in the generic plugin page. Verified installation, cancellation, rollback and connection management remain; actual release downloads and device behavior still require validation |
| WDH workbench | A complete embedded webpage/network/debugger/Profile workbench is historical design not confirmed as a current requirement | Existing session-owned WDH connections, Cloak selection and the chat request inspector remain. This change does not add a complete workbench or remove those existing capabilities |
| File changes | Per-turn deliverables and changed files; defer a separate Git changes page | Retain DSH deliverable cards and diff viewing without adding Git navigation |
| Accounts and upstream services | DecryptHub community login; retain developer tools; omit first-launch notices, automatic official-key onboarding, official telemetry, and session upload | Native account plugin supplies login, cancellation, logout, profile, points, and experience; models independently use DSH API adapters; production login awaits community endpoint acceptance |

## Acceptance requirements

Interactions reuse existing services and maintained controls. The product layer owns no second Agent, session log, or scroll state machine. Reasoning levels come only from the selected model and use the Harness effort menu. API channels retain credential handling and settings revision checks.

Component pages report installation, connection, and target facts only after reading their actual sources. Installing a CLI does not establish a device connection; connecting MCP does not select a target. Pending capabilities are not represented by static “Ready” cards or inactive action buttons.

Memory acceptance covers global availability across projects, project and session isolation, explicitly scoped reading and deletion, restart recovery, and read-only system-memory bodies. DSH import acceptance covers preservation of compatible plugins and configuration, naming conflicts, incompatible-item feedback, and unchanged source directories. Successful low-level MCP calls do not constitute acceptance of these product features.

UI acceptance covers actual windows, long content, narrow layouts, both palettes, keyboard input, IME, reload recovery, and messages during execution. A successful build and component tests do not constitute native-window acceptance. Source builds do not overwrite the fixed application or data the user is testing; only separately packaged and checked artifacts are run as a new version.
