# Pending owner Windows acceptance

Use a fresh isolated checkout of `8ac4b88c2c93e50b69a5972536f8b0609f77e234` with Node 24, npm 11, Docker Desktop in Linux-container mode and installed Edge or Chromium. Preserve the owner's existing install, profiles and held cases.

```powershell
git checkout --detach 8ac4b88c2c93e50b69a5972536f8b0609f77e234
git rev-parse HEAD
git status --porcelain
cd vnext
node --version
npm.cmd --version
docker version
npm.cmd ci --ignore-scripts
npm.cmd run test:runtime
npm.cmd run test:r0:runtime
npm.cmd run test:r0:browser -- "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
npm.cmd run test:final-browser -- "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
```

Substitute the installed browser path. Record the exact SHA and output. Verify the two Linux-skipped native checks run on Windows:

- W1 native Windows directory, child file and persisted-state privacy, including read-back of the expected ACL.
- W9 native Windows rejection of read-only fsync and durable publication through a writable exclusive handle.

Use a fresh synthetic profile for the agreed owner walkthrough of natural booking, clarification, exact appointment move and cancellation, both typed date shortcuts, safe name input, human support and tenant/persona switching. Confirm loading and action blocking during switches, a clean new view, and correct recovery/retry identity. Record observed outcomes against this SHA. Leave protected work held. Use synthetic fixtures and providers throughout.
