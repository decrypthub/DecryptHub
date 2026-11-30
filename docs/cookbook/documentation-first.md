---
description: "Locate a desktop change through documentation, update its owning reference, and verify the updated navigation."
---

# Documentation-first development

English | [中文](documentation-first.zh.md)

## Summary

This contributor tutorial takes a desktop request from a documented entry to a verified change with current documentation. It requires the repository instructions and a concrete task; it does not require reading every document or running every test.

## Table of Contents

- [Before looking up or changing code](#before-code)
- [After the change](#after-change)
- [Maintenance template](#maintenance-template)
- [Verification and delivery](#verification)

<a id="before-code"></a>
## Before looking up or changing code

1. Read the [task index](../README.md), choose the matching row, and read its owning document plus more-specific `AGENTS.md` files. Normally stop at one to three relevant documents; follow deeper links only when the task needs them.
2. Identify the responsible layer, implementation entry, dependencies affected by the request, and test owner. Use the [desktop map](../desktop-agent.md) for cross-layer work and the [architecture](../architecture.md) before changing packages.
3. Check the current working tree and inspect the actual symbols at those entries. Preserve existing uncommitted work. Documentation narrows inspection; it never replaces checking the current code.
4. If the index lacks the topic or a path is stale, search only the likely owning directories first. Expand scope only after that search fails. Record the reusable route in the index or the owning reference before delivery; do not leave the next agent to repeat the same discovery.

<a id="after-change"></a>
## After the change

Update the smallest document that owns the changed fact, in the same change as the implementation. Do not append a chronological task report to a standing reference.

| Changed fact | Update |
|---|---|
| Package behavior, configuration, failures, limitations | Owning package README and affected JSDoc |
| Cross-layer connection or source responsibility | [Desktop map](../desktop-agent.md) |
| New feature entry, moved source or document, changed owner | [Task index](../README.md) and affected inbound links |
| Public type or persistence semantics | Owning [subsystem reference](../subsystems/README.md) and required [persistence review](reviewing-persistence-type-changes.md) |
| Generated inventory | Owning source and generator output; never hand-edit generated English catalogs |
| Durable product decision | Owning decision document under the existing [documentation standard](../AGENTS.md) |

Keep one home per fact and link from higher-level pages. Update bilingual counterparts and re-record their pairing as required by the [i18n workflow](../i18n/README.md). If behavior, paths, configuration, and responsibility are unchanged, do not manufacture a documentation diff: report the exact owning document and why it remains accurate.

<a id="maintenance-template"></a>
## Maintenance template

For a new implementation topic, use the nearest existing package README or reference first. If no document owns the subject, create a focused reference with these sections, link it from the task index, and keep the paired language version aligned. Fill the template with actual names and observed evidence, not hypothetical implementation.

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
## Verification and delivery

First run the focused behavior checks selected through the [task index](../README.md#task-map). Run `pnpm run test:docs` for documentation changes and follow the [documentation-writing workflow](../../.agents/skills/dsh-doc-writing/SKILL.md) for full documentation validation. `git diff --check` checks whitespace; neither a valid link nor a green documentation check proves the product behavior. Do not default to a full product test suite for a local change.

Verify the document links resolve, source symbols still exist, and documented behavior agrees with the actual result. If source contradicts an implementation reference, fix that reference; if it contradicts an unresolved product decision, report the conflict rather than silently rewriting the decision. A missing environment prerequisite is a named verification limitation, not a successful behavior test.

Delivery names the index used, the changed implementation and documentation, actual check results, and remaining limitations. For a documentation-neutral change, name the reference checked and the concrete reason no update was needed. Delivery is incomplete when the implementation changed but its affected documentation or navigation remains stale.
