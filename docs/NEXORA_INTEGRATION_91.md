# Nexora 9.1 integration candidate

Development branch only. The CI performs unit tests, source-level route/component contract checks, lint, production build, and a separate offline browser smoke. Offline build uses a relative API and the preview flag; it is not a live end-to-end test. The existing legacy browser-flow script now expects the Nexora branding; its authenticated mock test remains a separate check.

Backend counterpart: alexby2g/viti-backend branch nexora-community-84-dev. Confirm its isolated CI before merging. Then test against isolated PostgreSQL and a private test bucket, with no production secrets. Community flags remain off by default.

Do not deploy the offline preview artifact as production. No production environment changes, merge, or automatic deployment are authorized by this commit.
