# CLAUDE.md

Instructions for AI coding agents working in this repository. Keep it short and current.

## What this is

<One or two lines: what the project does.>

## Stack

- Node 24 · TypeScript (strict)
- <main frameworks and libraries>
- CI/CD: GitHub Actions → <GitHub Pages | host>

## Commands (they mirror CI)

```bash
npm ci
npm run dev
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

## Architecture

- `src/…`: <entry point and main modules>
- <one line on data flow and external services>

## Conventions

- Branch from `main`, open a pull request, merge only with green CI.
- Commit messages and PR titles follow Conventional Commits (`feat:`, `fix:`, `chore:`…).
- New behaviour comes with tests.
- UI text in English and Brazilian Portuguese; code, commits and docs in English.
- New environment variables are documented in `.env.example`.

## Don't

- Commit secrets or a real `.env`.
- Push directly to `main`.
- Add a dependency without a clear need.
