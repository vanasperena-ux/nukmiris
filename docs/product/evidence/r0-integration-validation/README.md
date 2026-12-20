# R0 integrated candidate validation

Exact executable and integration SHA `6fa6d16562f194bfbe67ab7399bb4e51a29934d3`, tree `15f224e97e49a3ea940ded07667ec98f3deefcb4`. Commands ran from the pinned Linux checkout using synthetic providers and disposable fixtures. The scope and smoke boundaries are recorded in the outputs.

| Suite | Exit | Passed | Failed | Skipped | Evidence |
| --- | ---: | ---: | ---: | ---: | --- |
| legacy-install | 0 | — | — | — | [log](legacy-install.log) · [command](legacy-install.command) |
| image | 0 | — | — | — | [log](image.log) · [command](image.command) |
| install | 0 | — | — | — | [log](install.log) · [command](install.command) |
| typecheck | 0 | — | — | — | [log](typecheck.log) · [command](typecheck.command) |
| scope | 0 | — | — | — | [log](scope.log) · [command](scope.command) |
| legacy | 0 | 1089 | 0 | 0 | [log](legacy.log) · [command](legacy.command) |
| core | 0 | 993 | 0 | 0 | [log](core.log) · [command](core.command) |
| runtime | 0 | 54 | 0 | 2 | [log](runtime.log) · [command](runtime.command) |
| capacity | 0 | 4 | 0 | 0 | [log](capacity.log) · [command](capacity.command) |
| r0-browser | 0 | 1 | 0 | 0 | [log](r0-browser.log) · [command](r0-browser.command) |
| final-browser | 0 | 1 | 0 | 0 | [log](final-browser.log) · [command](final-browser.command) |
| rm1-browser | 0 | 1 | 0 | 0 | [log](rm1-browser.log) · [command](rm1-browser.command) |
| rc1-browser | 0 | 1 | 0 | 0 | [log](rc1-browser.log) · [command](rc1-browser.command) |
| services-browser | 0 | 1 | 0 | 0 | [log](services-browser.log) · [command](services-browser.command) |
| browser | 0 | 1 | 0 | 0 | [log](browser.log) · [command](browser.command) |
| capacity-browser | 0 | 1 | 0 | 0 | [log](capacity-browser.log) · [command](capacity-browser.command) |
| smoke-prepare | 0 | — | — | — | [log](smoke-prepare.log) · [command](smoke-prepare.command) |
| smoke | 0 | — | — | — | [log](smoke.log) · [command](smoke.command) |
| smoke-cleanup | 0 | — | — | — | [log](smoke-cleanup.log) · [command](smoke-cleanup.command) |

The two native Windows skips in the Linux portable suite are the ACL and fsync probes. See the earlier owner runtime and harness records for native results. The independently checked Windows archive is identified by hash in the published summary and was unavailable in the integration workspace. [Accepted scope and Windows summary](../r0-integration/WINDOWS-ACCEPTANCE.md) · [Environment](environment) · [Evidence hashes](evidence.sha256)
