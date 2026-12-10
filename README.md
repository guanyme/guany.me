# guany.me

▲ Guany's website

| Category     | Stack                                     |
| ------------ | ----------------------------------------- |
| Framework    | TanStack Start                            |
| Localization | Paraglide JS                              |
| Deployment   | Cloudflare Workers or Docker with Node.js |

## Install

```sh
pnpm install --frozen-lockfile
```

## Usage

Run `pnpm dev` for local development. Run `pnpm check` to check formatting, lint, and types.

### Cloudflare Workers

Use the production bundle to preview the Worker locally.

```sh
pnpm build
pnpm preview --host 127.0.0.1 --port 4179
```

Use `.dev.vars` for optional local settings such as `GITHUB_TOKEN` and `SITE_CONFIG_URL`. Vite preview runs with local bindings. Run `pnpm check:worker` for the full route suite, including HTTP compression.

For the production branch in Workers Builds, set the build command to `pnpm check:worker` and the deploy command to `pnpm exec cf deploy --prebuilt --no-provision`. Configure `GITHUB_TOKEN` and `SITE_CONFIG_URL` as runtime secrets in the Worker settings.

### Docker

```sh
docker compose up -d --build --wait
TEST_RUNTIME=node WORKER_PREVIEW_URL=http://127.0.0.1:3000 pnpm test:routes
```

Use `.env.example` as a template for an optional Compose `.env` file. Set `HOST_PORT` to publish the container on another port. The container reads `GITHUB_OWNER`, `GITHUB_TOKEN`, and `SITE_CONFIG_URL` at runtime. It caches public data in each Node.js process.

Set `VITE_SITE_URL` before either build to generate canonical URLs for another site origin. To include Git-based document update dates in a Docker build, run `node scripts/generate-content-timestamps.mjs` from a Git checkout before building the image.

To run the Node.js bundle directly, use `pnpm build:node` and `pnpm start:node`.

## License

[MIT](https://opensource.org/licenses/MIT) © Guany
