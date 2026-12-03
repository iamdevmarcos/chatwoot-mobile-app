# Code

Short guide for anyone writing in this repo. UI follows [`DESIGN.md`](DESIGN.md): tokens, radii, colors, and bans live there. Do not duplicate that spec here, and do not invent a hex, shadow, gradient, or radius outside it.

## Writing

The obvious path. One function, one reason to change. No layer, interface, or helper "for later".

The name says what the thing does. No comments in code, in any form. No TODO, no placeholder, no dead code.

Strict TypeScript. No `any`. No magic numbers: a named constant in the file that uses it.

Pure functions live outside the component. The component composes and wires state. Named exports. `function` for pure functions. `type` for data shapes.

A new abstraction only when the repo already requires that shape, or when two real call sites already exist.

## Where it lives

| What | Where |
|---|---|
| Screen | `src/screens/<feature>/` |
| Screen piece | `components/` next to the screen |
| Pure rule | `.ts` next to whoever uses it |
| Test | `specs/` next to the file |
| Global state | slice in `src/store/<domain>/` |
| UI copy | `src/i18n` (pt-BR is the source) |
| Style | `useTailwind` or `tailwind` from `@/theme` |

`@/` points at `src/`. Global state is already Redux Toolkit. Product copy is pt-BR, second person, direct. The brand is **cria.chat**, lowercase.

## UI

Neon is action and selection, always with black text on top. Forest is structure (header, human bubble). Violet is AI content only.

No `elevation` and no shadow on cards, buttons, or text. Touch target at least 44. An icon-only button has an `accessibilityLabel`.

## Tests

A change with runtime behavior ships with Jest in the neighboring `specs/`:

- one test for the success path
- one test for the failure the change introduces (validation, invalid state, permission, not found)

Typed mocks. A rename or a doc does not get an invented test.

## Scope

A new dependency only when the repo cannot already solve the problem. Do not invent a package name.

Secrets stay in env. Logs and responses do not carry tokens, passwords, or personal data.

## Check

On the touched file: `pnpm exec eslint --fix <file>`. On the change's spec: `pnpm test <spec>`.
