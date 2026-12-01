import DOMPurify from 'dompurify';
import katex from 'katex';
import { Marked, type TokenizerAndRendererExtension } from 'marked';
import 'katex/dist/katex.min.css';
import './markdown.css';

const citeButton =
  '<button type="button" class="cite-ref text-[0.8rem] font-medium text-blue-600 underline decoration-blue-600/35 underline-offset-2 hover:decoration-blue-600 dark:text-blue-400" data-cite="$1">[$1]</button>';

function renderKatex(formula: string, displayMode: boolean) {
  return katex.renderToString(formula.trim(), { displayMode, throwOnError: false, trust: false });
}

function findMath(src: string) {
  for (let index = 0; index < src.length; index++) {
    if (src[index] !== '\\') {
      if (src[index] === '$') return index;
      continue;
    }
    const next = src[index + 1];
    if (next === '(' || next === '[') return index;
    index += 1;
  }
  return undefined;
}

const blockRule = /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])/;
const inlineRule = /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$)/;

function tokenizeMath(src: string, block: boolean) {
  const match = (block ? blockRule : inlineRule).exec(src);
  if (!match) return undefined;
  const text = (match[1] ?? match[2] ?? match[3] ?? match[4] ?? '').trim();
  return { raw: match[0], text, display: block || Boolean(match[1] || match[2]) };
}

const blockMath: TokenizerAndRendererExtension = {
  name: 'blockMath',
  level: 'block',
  tokenizer(src) {
    const token = tokenizeMath(src, true);
    if (!token) return undefined;
    return { type: 'blockMath', ...token };
  },
  renderer(token) {
    return renderKatex(String(token.text ?? ''), true);
  },
};

const inlineMath: TokenizerAndRendererExtension = {
  name: 'inlineMath',
  level: 'inline',
  start(src) {
    return findMath(src);
  },
  tokenizer(src) {
    const token = tokenizeMath(src, false);
    if (!token) return undefined;
    return { type: 'inlineMath', ...token };
  },
  renderer(token) {
    return renderKatex(String(token.text ?? ''), Boolean(token.display));
  },
};

const parser = new Marked({ gfm: true, breaks: true, extensions: [blockMath, inlineMath] });

export function renderMarkdown(content: string) {
  const html = parser.parse(content || '', { async: false });
  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true, mathMl: true },
    ADD_DATA_URI_TAGS: ['img'],
  });
  return wrapMarkdownTables(clean);
}

export function renderAssistantMarkdown(content: string, citationNumbers: readonly number[] = []) {
  const clean = renderMarkdown(content);
  if (citationNumbers.length === 0) return clean;
  const valid = new Set(citationNumbers);
  return clean.replace(/\[(\d{1,3})\]/g, (match, num) => {
    const n = Number(num);
    if (!valid.has(n)) return match;
    return citeButton.replaceAll('$1', String(n));
  });
}

function wrapMarkdownTables(html: string) {
  const template = document.createElement('template');
  template.innerHTML = html;
  for (const table of template.content.querySelectorAll('table')) {
    if (table.parentElement?.classList.contains('md-table-scroll')) continue;
    const wrapper = document.createElement('div');
    wrapper.className = 'md-table-scroll';
    table.before(wrapper);
    wrapper.append(table);
  }
  return template.innerHTML;
}
