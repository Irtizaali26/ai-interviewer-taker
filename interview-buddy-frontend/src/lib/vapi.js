import VapiModule from "@vapi-ai/web"

// @vapi-ai/web's CJS build sets __esModule via Object.defineProperty rather
// than a literal assignment, which esbuild's static interop detection misses —
// Vite's pre-bundled chunk exports the raw CJS exports object instead of the
// unwrapped default, so the real constructor has to be pulled off .default here.
const Vapi = VapiModule.default ?? VapiModule

export const vapi = new Vapi(import.meta.env.VITE_VAPI_PUBLIC_KEY)
