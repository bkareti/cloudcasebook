/**
 * Remark plugin: turns "[verify …]" markers in Markdown text into amber chips.
 * Emits an `emphasis` node with hName/hProperties so remark-rehype renders a <span>.
 */
interface MdNode {
  type: string;
  value?: string;
  children?: MdNode[];
  data?: { hName?: string; hProperties?: Record<string, unknown> };
}

const MARKER = /(\[verify[^\]]*\])/g;
const IS_MARKER = /^\[verify([^\]]*)\]$/;

function transform(node: MdNode): void {
  if (!node.children) return;
  const next: MdNode[] = [];
  for (const child of node.children) {
    if (child.type === "text" && child.value && child.value.includes("[verify")) {
      for (const part of child.value.split(MARKER)) {
        if (!part) continue;
        const m = IS_MARKER.exec(part);
        if (m) {
          next.push({
            type: "emphasis",
            data: { hName: "span", hProperties: { className: ["verify-chip"], title: "Needs verification against current Salesforce documentation" } },
            children: [{ type: "text", value: `⚑ verify${m[1] ?? ""}` }],
          });
        } else {
          next.push({ type: "text", value: part });
        }
      }
    } else {
      transform(child);
      next.push(child);
    }
  }
  node.children = next;
}

export function remarkVerify() {
  return (tree: unknown) => {
    transform(tree as MdNode);
  };
}

/** Splits plain (non-Markdown) text into text and marker segments. */
export function splitVerify(text: string): { text: string; marker: boolean }[] {
  return text
    .split(MARKER)
    .filter(Boolean)
    .map((part) => {
      const m = IS_MARKER.exec(part);
      return m ? { text: `⚑ verify${m[1] ?? ""}`, marker: true } : { text: part, marker: false };
    });
}
