import { chapters, spinHome, spinPaperUrl } from './spin-course';
import papers from './spin-papers.json';
import payload from './library-files.json';

export type LibraryKind = 'paper' | 'note' | 'slides' | 'code' | 'image' | 'data' | 'other';

export interface LibraryCollection {
  slug: string;
  title: string;
  english: string;
  description: string;
  count: number;
}

export interface LibraryDocument {
  id: string;
  collection: string;
  collectionTitle: string;
  title: string;
  fileName: string;
  extension: string;
  kind: LibraryKind;
  format: string;
  description: string;
  tags: string[];
  bytes: number;
  size: string;
  url: string;
  readerUrl?: string;
  action: string;
}

const data = payload as unknown as {
  generatedAt: string;
  collections: LibraryCollection[];
  documents: LibraryDocument[];
};

export const libraryGeneratedAt = data.generatedAt;
const course = { slug: 'spintronics', title: '自旋电子学概论', english: 'Spintronics', description: '从自旋测量、量子计算到磁性器件的章节课件与经典论文。' };
const courseEntries: LibraryDocument[] = [
  ...chapters.map((chapter, index) => ({
    id: `spin-${chapter.slug}`, title: `第 ${index + 1} 章 · ${chapter.title}`, kind: 'slides' as const,
    format: '交互课件', description: chapter.lead, tags: [course.title, '量子计算', chapter.topic, chapter.demo],
    url: `${spinHome}${chapter.slug}/`, readerUrl: `${spinHome}${chapter.slug}/`, action: '进入课件',
    size: '站内课件', extension: 'WEB', fileName: chapter.concept,
  })),
  ...papers.map(paper => ({
    id: `spin-${paper.id}`, title: paper.guideTitle, kind: 'paper' as const, format: '经典论文',
    description: paper.finding, tags: [course.title, paper.label, paper.byline, paper.doi],
    url: `https://doi.org/${paper.doi}`, readerUrl: spinPaperUrl(paper.id), action: '阅读中文解读', size: `${paper.year}`, extension: 'WEB',
    fileName: `${paper.title} · ${paper.byline} · ${paper.journal} ${paper.volume}, ${paper.pages}`,
  })),
].map(entry => ({ ...entry, collection: course.slug, collectionTitle: course.title, bytes: 0 }));

export const libraryCollections = [...data.collections, { ...course, count: courseEntries.length }];
export const libraryDocuments = [...data.documents, ...courseEntries];
export const getLibraryDocument = (id: string) => libraryDocuments.find((document) => document.id === id);
