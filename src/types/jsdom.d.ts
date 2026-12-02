// Minimal typing for the part of jsdom used by scripts/check-diagrams.ts.
// (jsdom ships no types; @types/jsdom lags the major versions.)
declare module "jsdom" {
  export class JSDOM {
    constructor(html?: string, options?: { pretendToBeVisual?: boolean; url?: string });
    readonly window: Window & typeof globalThis;
  }
}
