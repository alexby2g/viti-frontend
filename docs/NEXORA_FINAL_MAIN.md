# Nexora 9.3 — final validation on main

The existing Viti Vercel project is the deployment target. Development branch: sensaciones-video-lab-67-dev; backend: nexora-community-84-dev. No new project is necessary.

Preflight: the development preview remains offline and must pass the three Nexora test suites plus the Quasar build in the Vercel build command. GitHub Actions also runs on development and main. Successful preview does not verify login, storage or the live API.

Final validation is performed on main as requested. Before integrating, record both main commit SHAs and the current production deployment, verify the isolated backend tests/migrations, confirm a database backup and an approved rollback plan. Both main branches are production-connected; a push can trigger automatic deployment. Do not push unverified code or use production data for destructive tests. Keep community features disabled until separately verified. Perform non-destructive smoke tests of the Nexora landing and Viti login/roles on main, and exercise writes and media uploads against isolated test data. Check actual deployment commit/status, not just a previous successful preview.

No merge, database migration, or production deployment was performed by this preparation commit.
