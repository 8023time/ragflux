import { Box, ScrollArea } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { createHighlighterCore, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import { RagFluxFailedState, RagFluxLoadingState } from '@/components/RagFluxState';
import { useIsDarkTheme } from '@/components/ThemeProvider';
import { cn } from '@/utils/class-name';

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
    ],
    engine: createJavaScriptRegexEngine(),
  });
  return highlighterPromise;
}

function codeLanguage(extension: string) {
  return EXTENSION_LANG[extension.toLowerCase()] ?? 'text';
}

export interface CodePreviewProps {
  url: string;
  extension: string;
  className?: string;
}

interface HighlightResult {
  url: string;
  dark: boolean;
  html?: string;
  failed?: boolean;
}

export function CodePreview({ url, extension, className }: CodePreviewProps) {
  const isDark = useIsDarkTheme();
  const sourceRef = useRef<{ url: string; code: string } | null>(null);
  const [result, setResult] = useState<HighlightResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    const dark = isDark;

    async function highlight() {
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

        const html = highlighter.codeToHtml(code, {
          lang: codeLanguage(extension),
          theme: dark ? 'github-dark' : 'github-light',
          tabindex: false,
          mergeSameStyleTokens: true,
        });
        if (!cancelled) setResult({ url, dark, html });
      } catch {
        if (!cancelled) setResult({ url, dark, failed: true });
      }
    }

    highlight();

    return () => {
      cancelled = true;
    };
  }, [url, extension, isDark]);

  const ready = result?.url === url && result.dark === isDark;
  const failed = ready && !!result.failed;
  const html = ready && !result.failed ? result.html : undefined;

  return (
    <Box className={cn('relative h-full min-h-0 w-full', className)}>
      {html !== undefined && (
        <ScrollArea h="100%" scrollbars="xy" styles={{ content: { minHeight: '100%' } }}>
          <Box
            className="min-h-full [&_.shiki]:m-0 [&_.shiki]:overflow-visible [&_.shiki]:p-4 [&_.shiki]:font-mono [&_.shiki]:text-sm"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </ScrollArea>
      )}
      {!ready && <RagFluxLoadingState className="absolute inset-0 z-10 bg-(--mantine-color-body)" />}
      {failed && <RagFluxFailedState className="absolute inset-0 h-full" description="代码预览失败" />}
    </Box>
  );
}
