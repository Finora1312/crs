# CRS technical baseline — 7 December 2026

| Component | Pin | Verification |
|---|---:|---|
| Node.js | 26.14.0 | Official Node.js release notes list v26.14.0 on 30 November 2026; Node 26 is Active LTS. |
| Next.js | 16.5.0 | Official Next.js GitHub release v16.5.0 published 2 December 2026; Next.js 16 is Active LTS. |
| React | 19.3.1 | npm's current package version on 7 December 2026. |
| Prisma ORM | 7.10.1 | Prisma ORM v7.10.1 release; Prisma ORM 8 remains pre-release, so v7 is the stable line selected for CRS. |
| Playwright | 1.65.2 | npm's current package version on 7 December 2026. |
| TypeScript | 5.9.3 | Selected compatible TypeScript 5.9 line for the Next.js 16/Prisma 7 project. |

Prisma 7 uses the ESM `prisma-client` generator with an explicit output directory, `prisma.config.ts`, and a PostgreSQL driver adapter. Generated client code is placed in `src/generated/prisma` and is not committed; it is regenerated during the CI/build process.

## Upstream references
- Node.js releases: https://github.com/nodejs/node/releases
- Node.js release schedule: https://github.com/nodejs/Release
- Next.js v16.5.0 release: https://github.com/vercel/next.js/releases/tag/v16.5.0
- Next.js support policy: https://nextjs.org/support-policy
- Prisma ORM v7.10.1 release: https://github.com/prisma/orm/releases
- Prisma ORM release status: https://www.prisma.io/docs/orm/release-status
- Prisma 7 client generation: https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/generating-prisma-client
- Prisma 7 driver adapters: https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/database-drivers
- React versions: https://react.dev/versions
- Playwright package releases: https://www.npmjs.com/package/@playwright/test

Exact dependency pins do not replace the required committed npm lockfile. CI resolves the initial lockfile and later installations must use `npm ci`.
