# R0 G1 N1 validation

Tested executable `d25d970f4ce3b1c3a6abf7975d6c20793145a5c7`. Previous independently reviewed executable `8ac4b88c2c93e50b69a5972536f8b0609f77e234`. The subsequent PR head contains this evidence package. [Claude’s N1 finding](https://github.com/vanasperena-ux/nukmiris/pull/30#issuecomment-7291284259)

The sealed view state identifies completed, choice-less attendance, permission, withdrawal and expiry replies produced in an eligible conversation. A failed contextual read emits choice-less safe retry guidance and rechecks context on retry. A successful read that finds a protection retains the prior held response including its assistance choice. Ordinary text retains the current unexpired appointment picker. The existing claim gate and reminder precedence remain in use. A newly reopened natural intent checks appointment protections before routing and opens a workflow only.

Node 24, npm 11, pinned PostgreSQL 17.11 and Chromium on Linux. Synthetic fixtures and providers. From `vnext/`, use `npm run <suite>`, `npm test` for core and pass `-- /usr/bin/chromium` to the browser scripts. The suites below overlap.

| Suite | Passed | Failed | Skipped | Output |
| --- | ---: | ---: | ---: | --- |
| `typecheck` | — | — | — | [stdout](logs/typecheck.log) |
| `check:scope` | — | — | — | [stdout](logs/check-scope.log) |
| `test` | 993 | 0 | 0 | [stdout](logs/test.log) |
| `test:r0:runtime` | 3 | 0 | 0 | [stdout](logs/test-r0-runtime.log) |
| `test:rm1:runtime` | 2 | 0 | 0 | [stdout](logs/test-rm1-runtime.log) |
| `test:rc1:runtime` | 3 | 0 | 0 | [stdout](logs/test-rc1-runtime.log) |
| `test:r0:browser` | 1 | 0 | 0 | [stdout](logs/test-r0-browser.log) |
| `test:rm1:browser` | 1 | 0 | 0 | [stdout](logs/test-rm1-browser.log) |
| `test:rc1:browser` | 1 | 0 | 0 | [stdout](logs/test-rc1-browser.log) |
| `test:final-browser` | 1 | 0 | 0 | [stdout](logs/test-final-browser.log) |

The native Windows ACL and fsync checks and owner walkthrough remain pending. R0 remains open. [Focused Claude re-review](CLAUDE-REREVIEW.md) · [Machine results](results.json) · [SHA-256 manifest](evidence.sha256)
