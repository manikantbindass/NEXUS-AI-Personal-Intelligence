# Phase 9 implementation plan

The existing PDF tool is temporary and the existing optional chat provider only classifies instructions. PostgreSQL has an owner-protected document table but no persistent chunks or embedding provider. The native development installation has no vector extension.

1. Extend the existing table and owner policies, keeping originals encrypted. Track versions, collections, leased background jobs, chunks, vectors and aggregate usage. Gate visibility on a successful current version.
2. Parse bounded, validated files in cancellable workers. Keep section, PDF page, slide and sheet locations. Support local OCR and report failures explicitly.
3. Combine offline embedding similarity and lexical evidence with filters, conservative answer selection and inspectable citations. Reuse unchanged vectors within an account.
4. Connect the authenticated dashboard and read-only Research tool to the index. Keep original PDF search, specialist tools and approvals separate. Resolve chat citations against live data so removals take effect.
5. Verify migration round trips, format coverage, isolation, recovery, grounding, latency and browser flows. Document configuration, limits, test outcomes and screenshots before review.
