import { getCollection } from 'astro:content';
import GithubSlugger from 'github-slugger';
import { toString } from 'mdast-util-to-string';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { projects } from '../data/projects';
import { bittalking } from '../data/lab';
import { chapters } from '../data/spin-course';
import { study } from '../data/spin-study';
import papers from '../data/spin-papers.json';
import { publicPdfSections } from './library-pdf-index';
import { libraryDocuments } from '../data/library';

export interface SiteSection {
  title: string;
  url: string;
  text: string;
}

export interface SiteEntry {
  id: string;
  kind: 'note' | 'shelf' | 'project' | 'library';
  title: string;
  description: string;
  url: string;
  tags: string[];
  sections: SiteSection[];
}

function sectionsFromMarkdown(body: string, url: string, title: string): SiteSection[] {
  const tree = unified().use(remarkParse).parse(body);
  const slugger = new GithubSlugger();
  const sections: SiteSection[] = [];
  let heading = title;
  let href = url;
  let text = '';

  function flush() {
    const content = text.trim();
    if (!content) return;
    for (let start = 0; start < content.length; start += 1200) {
      sections.push({ title: heading, url: href, text: content.slice(start, start + 1200) });
    }
    text = '';
  }

  for (const node of tree.children) {
    if (node.type === 'heading') {
      flush();
      heading = toString(node);
      const slug = slugger.slug(heading);
      href = node.depth <= 3 ? `${url}#${slug}` : url;
    } else if (node.type !== 'html' && node.type !== 'code') {
      const value = toString(node).trim();
      if (value) text += `${value}\n`;
    }
  }
  flush();
  return sections;
}

export async function buildSiteIndex(): Promise<SiteEntry[]> {
  const [notes, shelf, libraryNotes, pdfSections] = await Promise.all([
    getCollection('notes', ({ data }) => !data.draft),
    getCollection('shelf'),
    getCollection('library'),
    publicPdfSections(libraryDocuments),
  ]);

  const libraryText = new Map(libraryNotes.map(note => [note.id, note.body]));
  function librarySections(doc: typeof libraryDocuments[number]): SiteSection[] {
    const url = doc.readerUrl || doc.url;
    const section = (anchor: string, title: string, text: string) => ({ title, url: `${url}#${anchor}`, text });
    const ch = chapters.find(ch => `spin-${ch.slug}` === doc.id);
    if (ch) {
      const n = study[ch.slug];
      return [
        section('concepts', ch.introduction, [ch.lead, ...ch.terms.flat()].join(' ')),
        section('principle', ch.concept, [ch.formula, ...ch.steps].join(' ')),
        section('derivation', `公式推导 · ${n.derivation.title}`, n.derivation.lines.flat().join(' ')),
        section('example', `计算实例 · ${n.example.title}`, [n.example.setup, ...n.example.rows.flat(), n.example.takeaway].join(' ')),
        section('interactive', ch.demo, `${ch.demoCaption} ${ch.parameter}范围 ${ch.min} 到 ${ch.max}${ch.unit}。`),
        section('comparison', n.comparison.title, n.comparison.states.map(s => s.slice(1).join(' ')).join(' ')),
        section('evidence', n.evidence.title, [n.evidence.observed, n.evidence.inference, n.evidence.limit].join(' ')),
      ];
    }
    const paper = papers.find(p => `spin-${p.id}` === doc.id);
    if (paper) return [section('background','研究背景', `${paper.title} (${paper.year}) ${paper.context}`), section('method','研究方法',paper.method), section('findings','研究结果与解读',`${paper.finding} ${paper.interpretation} DOI ${paper.doi}`)];
    const body = libraryText.get(doc.id);
    if (body) return sectionsFromMarkdown(body, url, doc.title);
    return pdfSections.get(doc.id) || [{ title: '馆藏说明', url, text: `仅有馆藏说明。${doc.fileName} ${doc.description}` }];
  }

  return [
    { id: 'bittalking', kind: 'project', title: bittalking.name, description: bittalking.description, url: '/projects/bittalking/', tags: bittalking.topics, sections: [{ title: bittalking.name, url: '/projects/bittalking/', text: `${bittalking.description} 文字、图片、语音、文件分享。面向 Android、macOS 和 iPhone 打磨跨平台体验，平台开放情况以官网为准。通过官网申请邀请码。官网：${bittalking.url}` }] },
    ...notes.map((note) => {
      const url = `/notes/${note.id}/`;
      return {
        id: note.id,
        kind: 'note' as const,
        title: note.data.title,
        description: note.data.description,
        url,
        tags: note.data.tags,
        sections: sectionsFromMarkdown(note.body, url, note.data.title),
      };
    }),
    ...shelf.map((entry) => {
      const url = `/shelf/${entry.id}/`;
      return {
        id: entry.id,
        kind: 'shelf' as const,
        title: entry.data.title,
        description: `${entry.data.kind} · ${entry.data.status}${entry.data.rating ? ` · ${entry.data.rating}/10` : ''}`,
        url,
        tags: [entry.data.kind, entry.data.status, entry.data.alt].filter(Boolean),
        sections: [
          ...sectionsFromMarkdown(entry.body, url, entry.data.title),
          ...(entry.data.quotes.length > 0
            ? [{ title: '金句摘抄', url, text: entry.data.quotes.join('\n') }]
            : []),
        ],
      };
    }),
    ...libraryDocuments.map((document) => ({
      id: `library-${document.id}`,
      kind: 'library' as const,
      title: document.title,
      description: `${document.collectionTitle} · ${document.format} · ${document.description}`,
      url: document.readerUrl || document.url,
      tags: document.tags,
      sections: librarySections(document),
    })),
    ...projects.map((project) => ({
      id: project.slug,
      kind: 'project' as const,
      title: project.name,
      description: project.description,
      url: `/projects/${project.slug}/`,
      tags: [project.language, ...project.topics],
      sections: [{ title: project.name, url: `/projects/${project.slug}/`, text: `${project.description} ${project.overview}` }],
    })),
  ];
}
