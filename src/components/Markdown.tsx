import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { MermaidDiagram } from "@/components/MermaidDiagram";
import { remarkVerify } from "@/lib/markdown/remark-verify";

interface HastLike {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastLike[];
}

const textOf = (n: HastLike): string => (n.type === "text" ? (n.value ?? "") : (n.children ?? []).map(textOf).join(""));

const components: Components = {
  // ```mermaid fences render as diagrams; everything else stays a code block.
  pre({ node, children }) {
    const first = (node as unknown as HastLike | undefined)?.children?.find((c) => c.type === "element");
    const classes = first?.properties?.className;
    if (first?.tagName === "code" && Array.isArray(classes) && classes.map(String).includes("language-mermaid")) {
      return <MermaidDiagram code={textOf(first)} />;
    }
    return <pre>{children}</pre>;
  },
  a({ href, children }) {
    const external = Boolean(href && /^https?:/.test(href));
    return (
      <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
};

const inlineComponents: Components = {
  ...components,
  p({ children }) {
    return <>{children}</>;
  },
};

/** Renders stored Markdown (GFM) with Mermaid fences and [verify] chips. Raw HTML is not allowed. */
export function Markdown({ children, inline = false, className = "" }: { children: string; inline?: boolean; className?: string }) {
  if (inline) {
    return (
      <span className={className}>
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkVerify]} components={inlineComponents}>
          {children}
        </ReactMarkdown>
      </span>
    );
  }
  return (
    <div className={`md ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkVerify]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
