# β PR 1 · GO recorded

[Claude's independent review](https://github.com/vanasperena-ux/nukmiris/pull/37#issuecomment-7962851528) issued **GO** for [612153be81192ddb8a9c7a4063dd0f7e5ff15bc3](https://github.com/vanasperena-ux/nukmiris/commit/612153be81192ddb8a9c7a4063dd0f7e5ff15bc3) against accepted α `3fc6d16c3649466db30e21f9750eea3e0f667dd7`. The owner authorized this exact foundation for [PR 2](../r1-1-beta-2/README.md). All PRs stay unmerged.

## Independently reproduced by Claude

Claude recomputed all 17 manifest digests, checked the unchanged R0 and α boundaries and applied the manifest through 016 in scratch PostgreSQL 16. The project runner uses pinned PostgreSQL 17.11. Claude reviewed the SHA-pinned Node and Chromium evidence without rerunning those suites.

| SQL probe | Observed result on PR 1 |
|---|---|
| Two owners, cross-business action and invite replay | Correct owner scopes. Foreign card and second redemption rejected. Approval in B preserved the existing owner session in A. |
| Two choices and a 29-day session | No bound resolution until selection. Unbound team and assigned requests denied. Foreign selection denied. Bind and switch preserved 86,399 seconds remaining and invalidated old tickets. |
| Employee projection, revoke and owner protection | One assigned customer only. Owner operations rejected. Revocation invalidated the bound session. Owner self-revocation denied. |
| R0 definer deactivation | Membership deleted, invitation suspended, event recorded. Reactivation restored zero grants. |
| Real auth and proof login roles | No table privileges in core or auth and no public schema usage. Neither login can read the mailbox. Proof staging without an assertion returned false. An unstaged proof failed. Auth cannot stage assertions or request resets directly. Proof cannot issue sessions. |
| Effective privileges | 15 auth and four proof entry points. Definers owned by NOLOGIN wp1_auth_reader with fixed pg_catalog search path. Private helpers stayed private. No worker or tenant grants on invitation, event or challenge tables. |

The [full review, §3](https://github.com/vanasperena-ux/nukmiris/pull/37#issuecomment-7962851528) is authoritative for exact grants. PR 2 adds two auth entry points that require fresh review.

## Findings and next checks

| Finding | Disposition and gate |
|---|---|
| β1-01 | PR 2 labels local email **Correo no verificado (simulación)** and shows request time on the card and confirmation. Browser regression added. Real verification stays in R3. |
| β1-02 | Ten passes on unchanged #37 across services, N1, R0 parity, RC1 and reminders. PR 2 exercises actual fixture save, same-request replay, application denial and preserved history. [Results](../r1-1-beta-2/results.log). |
| β1-03 | Owner adopted one person per card. Use a new card for a replacement, never transfer historical appointments. PR 2 checks prior approvals, fails on ambiguous migrations and caps each page at 25. |
| β1-04 | Integrated Windows 11/Edge and approved phone gates must inspect global history and address suggestions for join and reset URLs. Document any retention without recording the capability. CDP session history alone is insufficient. |
| β1-05 | Current source throttle is effectively shared on loopback. Check interference with USB reverse at transport review and revisit client identification at R3. Never trust forwarded headers from arbitrary callers. |
| β1-06 | PR 2 fills revoke actor/time on approved invitations. Missing profile scope on logout and pruning expired invitations remain optional maintenance. The two synthetic scopes are fixed. Expiry still denies use. |

At the final integrated Windows gate also test all three operator commands from case-varied PowerShell paths and confirm installed session selection, relaunch and absolute expiry. No device, trust or transport authorization follows from this GO.
