import papers from '../../../data/spin-papers.json';

export function GET() {
  const entries = papers.map(paper => `@article{${paper.id}${paper.year},
  author = {${paper.authors.join(' and ')}},
  title = {{${paper.title}}},
  journal = {${paper.journal}},
  year = {${paper.year}},
  volume = {${paper.volume}},
  pages = {${paper.pages.replace('-', '--')}},
  doi = {${paper.doi}}
}`);
  return new Response(entries.join('\n\n') + '\n', { headers: { 'Content-Type': 'application/x-bibtex; charset=utf-8' } });
}
