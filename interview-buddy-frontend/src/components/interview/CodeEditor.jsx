import EditorModule from "react-simple-code-editor"
import PrismModule from "prismjs/components/prism-core"
import "prismjs/components/prism-clike"
import "prismjs/components/prism-c"
import "prismjs/components/prism-cpp"
import "prismjs/components/prism-java"
import "prismjs/components/prism-javascript"
import "prismjs/components/prism-python"

import { cn } from "@/lib/utils"
import { CODE_LANGUAGES } from "@/config/constants"

// Both packages ship CommonJS whose `__esModule` flag Vite's pre-bundling can
// miss, so the default import may be the raw exports object (same issue as
// @vapi-ai/web in lib/vapi.js) — unwrap it either way.
const Editor = EditorModule.default ?? EditorModule
const Prism = PrismModule.default ?? PrismModule

const PRISM_GRAMMAR = {
  [CODE_LANGUAGES.PYTHON]: "python",
  [CODE_LANGUAGES.JAVASCRIPT]: "javascript",
  [CODE_LANGUAGES.JAVA]: "java",
  [CODE_LANGUAGES.CPP]: "cpp",
}

const highlight = (code, language) => {
  const name = PRISM_GRAMMAR[language]
  const grammar = name && Prism.languages[name]
  return grammar ? Prism.highlight(code, grammar, name) : Prism.util.encode(code)
}

/**
 * Syntax-highlighted code editor for the coding workspace (Module 4). Token
 * colours come from the `.code-editor` rules in index.css (semantic tokens).
 * Tab inserts four spaces; Shift+Tab outdents.
 * @param {{ id: string, value: string, onChange: (code: string) => void, language: string, placeholder?: string, className?: string }} props
 */
export function CodeEditor({ id, value, onChange, language, placeholder, className }) {
  return (
    <div
      className={cn(
        "code-editor max-h-[28rem] min-h-56 overflow-auto rounded-lg border border-input bg-muted/40 transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/50",
        className,
      )}
    >
      <Editor
        value={value}
        onValueChange={onChange}
        highlight={(code) => highlight(code, language)}
        textareaId={id}
        placeholder={placeholder}
        padding={12}
        tabSize={4}
        insertSpaces
        className="min-h-56 font-mono text-sm leading-relaxed text-foreground"
        textareaClassName="outline-none"
      />
    </div>
  )
}
