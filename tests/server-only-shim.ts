// Vitest runs in Node, so the real 'server-only' package (which throws when
// loaded outside an RSC graph) needs to be replaced. This file is aliased in
// vitest.config.ts for the 'server-only' specifier.
export {};
