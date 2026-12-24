export const SAMPLE_LOG = `2026-12-22T21:00:01.000Z ##[group]Run actions/checkout@v4
2026-12-22T21:00:04.000Z Syncing repository
2026-12-22T21:00:05.000Z ##[endgroup]
2026-12-22T21:00:06.000Z ##[group]Run npm ci
2026-12-22T21:00:40.000Z added 412 packages in 34s
2026-12-22T21:00:41.000Z ##[endgroup]
2026-12-22T21:00:42.000Z ##[group]Run npm test
2026-12-22T21:01:10.000Z PASS src/cart.test.ts
2026-12-22T21:01:22.000Z FAIL src/checkout.test.ts
2026-12-22T21:01:22.100Z AssertionError: expected total 42.00 to equal 39.99
2026-12-22T21:01:23.000Z Authorization: Bearer sampletoken1234567890
2026-12-22T21:01:24.000Z Tests: 1 failed, 87 passed, 88 total
2026-12-22T21:01:25.000Z ##[error]Process completed with exit code 1.
`;
