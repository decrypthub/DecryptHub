---
kind: upgrade-guide
description: Community account balances and coin-center destinations use coins instead of points.
---

# Community coin fields

English | [中文](guide.zh.md)

## Change

Community profiles expose `coins` and `experience`. The account bridge destination is `coins`, opening `/coins`; the UI labels the spendable balance as Coins. The community API no longer emits its retired balance alias. Older desktop clients must be updated with the community release.

## Migration

1. Apply the community API reward-column migration during a coordinated maintenance window and deploy the matching Web/API release.
2. Install the desktop build containing the updated community account bridge. Custom consumers of `CommunityProfile` and `CommunityAccountBridge.open` must use `coins`.
3. Keep the encrypted community credential file. A cached identity without a coin balance remains signed in with an unknown balance; the account page refreshes it from the issuer without reading the retired field.
4. Confirm Settings → Account displays Coins and Experience independently and the coin-center action opens `/coins`. Offline cached balances remain unknown until a successful refresh; they are not replaced with zero.
