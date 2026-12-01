import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { LibraryDocument } from '../data/library';
import type { SiteSection } from './site-index';

// Only public, catalogued PDFs are opened. Keep the site-wide index small.
export async function publicPdfSections(documents: LibraryDocument[]) {
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const result = new Map<string, SiteSection[]>();
  for (const doc of documents.filter(d => d.extension === 'PDF' && d.url.startsWith('/library/files/'))) {
    const task = getDocument({ data: new Uint8Array(await readFile(join(process.cwd(), 'public', decodeURIComponent(doc.url)))), verbosity: 0, useSystemFonts: true });
    try {
      const pdf = await task.promise;
      const sections: SiteSection[] = [];
      for (let n = 1; n <= Math.min(pdf.numPages, 3); n++) {
        const content = await (await pdf.getPage(n)).getTextContent();
        const text = content.items.map(i => 'str' in i ? i.str : '').join(' ').replace(/\s+/g, ' ').trim();
        const abstract = n === 1 ? text.search(/\babstract\b|摘\s*要/i) : -1;
        const excerpt = text.slice(Math.max(0, abstract), Math.max(0, abstract) + 820);
        if (excerpt.length > 40) sections.push({title: `PDF 第 ${n} 页摘录`,url: `${doc.url}#page=${n}`,text: excerpt});
      }
      if (sections.length) result.set(doc.id, sections);
    } catch { console.warn(`PDF 仅收录馆藏说明：${doc.id}`); }
    finally { await task.destroy(); }
  }
  return result;
}
