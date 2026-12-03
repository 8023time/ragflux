import { Box, ScrollArea } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { useIsDarkTheme } from '@/components/ThemeProvider';
import { cn } from '@/utils/class-name';
import { charRangeFromPositions, type HighlightRange } from '@/utils/highlight';

const EXTENSION_LANG: Record<string, string> = {
  js: 'javascript',
  jsx: 'jsx',
  ts: 'typescript',
  tsx: 'tsx',
  py: 'python',
  java: 'java',
  c: 'c',
  cpp: 'cpp',
  h: 'c',
  php: 'php',
  go: 'go',
  sh: 'shellscript',
  cs: 'csharp',
  kt: 'kotlin',
  sql: 'sql',
  rs: 'rust',
  vue: 'vue',
  html: 'html',
  htm: 'html',
};

let highlighterPromise: Promise<HighlighterCore> | null = null;

function loadCodeHighlighter() {
  highlighterPromise ??= createHighlighterCore({
    themes: [import('@shikijs/themes/github-light'), import('@shikijs/themes/github-dark')],
    langs: [
      import('@shikijs/langs/javascript'),
      import('@shikijs/langs/jsx'),
      import('@shikijs/langs/typescript'),
      import('@shikijs/langs/tsx'),
      import('@shikijs/langs/python'),
      import('@shikijs/langs/java'),
      import('@shikijs/langs/c'),
      import('@shikijs/langs/cpp'),
      import('@shikijs/langs/php'),
      import('@shikijs/langs/go'),
      import('@shikijs/langs/bash'),
      import('@shikijs/langs/csharp'),
      import('@shikijs/langs/kotlin'),
      import('@shikijs/langs/sql'),
      import('@shikijs/langs/rust'),
      import('@shikijs/langs/vue'),
      import('@shikijs/langs/html'),
    ],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighterPromise;
}

function codeLanguage(extension: string) {
  return EXTENSION_LANG[extension.toLowerCase()] ?? 'text';
}

function decorationFor(code: string, range: { start: number; end: number } | undefined) {
  if (!range) return undefined;
  const start = Math.max(0, Math.min(range.start, code.length));
  const end = Math.max(start, Math.min(range.end, code.length));
  return end > start ? [{ start, end, properties: { class: 'ragflux-highlight' } }] : undefined;
}

export interface CodePreviewProps {
  url: string;
  extension: string;
  className?: string;
  highlight?: HighlightRange;
}

interface HighlightResult {
  url: string;
  dark: boolean;
  range?: { start: number; end: number };
  html?: string;
  failed?: boolean;
}

export function CodePreview({ url, extension, className, highlight }: CodePreviewProps) {
  const isDark = useIsDarkTheme();
  const sourceRef = useRef<{ url: string; code: string } | null>(null);
  const [result, setResult] = useState<HighlightResult | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  // 记录已滚动过的高亮 key，避免切主题等无关的重渲染再次滚动。
  const scrolledKeyRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const dark = isDark;

    async function render() {
      try {
        let code = sourceRef.current?.url === url ? sourceRef.current.code : undefined;
        if (code === undefined) {
          const response = await fetch(url);
          if (!response.ok) throw new Error('代码加载失败');
          code = await response.text();
          if (cancelled) return;
          sourceRef.current = { url, code };
        }

        const highlighter = await loadCodeHighlighter();
        if (cancelled) return;

        const range = charRangeFromPositions(code, highlight?.positions);
        const html = highlighter.codeToHtml(code, {
          lang: codeLanguage(extension),
          theme: dark ? 'github-dark' : 'github-light',
          tabindex: false,
          mergeSameStyleTokens: true,
          decorations: decorationFor(code, range),
        });
        if (!cancelled) setResult({ url, dark, range, html });
      } catch {
        if (!cancelled) setResult({ url, dark, failed: true });
      }
    }

    render();

    return () => {
      cancelled = true;
    };
  }, [url, extension, isDark, highlight]);

  const ready = !!result && result.url === url && result.dark === isDark;
  const html = ready ? result?.html : undefined;

  // 高亮区间变化时滚动到高亮处。区间取自已渲染的结果，避免在异步重绘期间命中上一份 HTML 的旧高亮。
  useEffect(() => {
    const rendered = result?.html;
    const range = result?.range;
    if (!rendered || !range) return;
    const key = `${url}:${range.start}-${range.end}`;
    if (key === scrolledKeyRef.current) return;

    const viewport = viewportRef.current;
    const mark = viewport?.querySelector<HTMLElement>('.ragflux-highlight');
    if (!viewport || !mark) return;

    scrolledKeyRef.current = key;
    const viewportRect = viewport.getBoundingClientRect();
    const markRect = mark.getBoundingClientRect();
    const targetTop = viewport.scrollTop + markRect.top - viewportRect.top - viewportRect.height / 3;

    viewport.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  }, [result, url]);

  return (
    <Box key={url} className={cn('relative h-full min-h-0 w-full', className)}>
      {html !== undefined && (
        <ScrollArea viewportRef={viewportRef} h="100%" scrollbars="xy" styles={{ content: { minHeight: '100%' } }}>
          <Box
            className="min-h-full [&_.shiki]:m-0 [&_.shiki]:overflow-visible [&_.shiki]:p-4 [&_.shiki]:font-mono [&_.shiki]:text-sm"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </ScrollArea>
      )}
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {ready && result?.failed && <RagFluxFailedState className="absolute inset-0 h-full" description="代码预览失败" />}
    </Box>
  );
}
