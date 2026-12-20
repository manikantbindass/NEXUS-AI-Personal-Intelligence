# Phase 11 · Implementation plan

1. Keep the existing FastAPI service, PostgreSQL owner policies, session guards, dashboard and read-only specialist registry. Extend the current lifespan worker pattern. Celery is not installed.
2. Version validated workflow graphs, pin each execution to one version, and checkpoint step results under a recoverable lease. Use database uniqueness for schedule, event and manual idempotency. Store sensitive inputs and results through the existing encryption type.
3. Add daily, weekly, monthly and custom schedules, a transactional event inbox and nine opt-in personal templates. Reuse authorized sources and label missing evidence.
4. Keep consequential external operations out of the scheduler. Use exact, expiring human decisions for local actions. Send optional report emails only through the existing Google approval executor.
5. Add a visual editor, history and reports, central approval cards, notification preferences and execution statistics. Exercise timing, concurrency, crashes, replay, permissions, browser layouts and earlier phase regression tests. Record results and operational limits.
