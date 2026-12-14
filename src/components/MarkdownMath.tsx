"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import "katex/contrib/mhchem";

export function MarkdownMath({
  content,
  inline = false,
}: {
  content: string;
  inline?: boolean;
}) {
  if (!content.trim()) {
    if (inline) return null;
    return (
      <div className="rounded-xl border border-dashed border-[#1E1F23]/25 bg-[#FAF8F3] p-6 text-center text-sm text-slate-600">
        Belum ada ringkasan teks untuk materi ini.
      </div>
    );
  }

  if (inline) {
    return (
      <span className="markdown-math inline text-sm leading-relaxed text-inherit">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            p: ({ children }) => <span>{children}</span>,
            strong: ({ children }) => (
              <strong className="font-bold">{children}</strong>
            ),
            code: ({ children }) => (
              <code className="rounded bg-[#FAF8F3] px-1 py-0.5 font-mono text-[0.9em]">
                {children}
              </code>
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div className="markdown-math space-y-4 text-sm leading-relaxed text-[#1E1F23] sm:text-base sm:leading-7">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h2 className="font-heading mt-6 mb-2 text-xl font-bold text-[#1E1F23] first:mt-0">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h3 className="font-heading mt-5 mb-2 text-lg font-bold text-[#1E1F23] first:mt-0">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="font-heading mt-4 mb-1.5 text-base font-bold text-[#1E1F23] first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="text-slate-700">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-5 text-slate-700">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 pl-5 text-slate-700">
              {children}
            </ol>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-[#1E1F23]">{children}</strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="rounded-r-xl border-l-4 border-[#EA582C] bg-[#FAF8F3] px-4 py-3 text-slate-700">
              {children}
            </blockquote>
          ),
          code: ({ children, className }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-xl border border-[#1E1F23]/20 bg-[#1E1F23] p-4 font-mono text-xs text-slate-100">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded-md bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[0.9em] text-[#1E1F23]">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto rounded-xl border border-[#1E1F23]/20">
              <table className="w-full border-collapse text-left text-sm">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-[#1E1F23]/20 bg-[#FAF8F3] px-3.5 py-2 font-bold text-[#1E1F23]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-[#1E1F23]/10 px-3.5 py-2 text-slate-700">
              {children}
            </td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
