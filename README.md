# Nebula Fly
Engineering, knowledge and flight tools for FPV pilots. Created by Geovanni Lima (AGNNI, @agnni.fpv).

The official Production domain for Nebula Fly v2.0.0 is [nebulafly.app](https://nebulafly.app). The [Vercel address](https://nebula-fly-app.vercel.app) remains operational as a fallback.

See [optional analytics](docs/ANALYTICS.md) for consent, privacy and release controls.

## Development
Install dependencies with `npm ci`, configure environment variables privately, then `npm run dev`. Run `npm run lint`, `npx tsc --noEmit` and `npm run build` before approval. See [NDCP](docs/NDCP.md), [handoff](docs/HANDOFF.md) and [module registry](docs/MODULE_REGISTRY.md).

## License
Original software and associated documentation: [MIT](LICENSE). Branding and third-party materials: see [copyright](COPYRIGHT.md).

## Original framework setup notes
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
