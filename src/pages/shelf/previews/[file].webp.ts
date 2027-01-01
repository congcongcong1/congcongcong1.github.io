import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import sharp from 'sharp';
import { shelfImage } from '../../../lib/shelf-images';

export const getStaticPaths = (async () => {
  const sources = new Set((await getCollection('shelf')).flatMap(e => e.data.images));
  const images = await Promise.all([...sources].map(shelfImage));
  return images.flatMap(image => image?.variants.map(props => ({ params: { file: props.file }, props })) ?? []);
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props: { path, width, quality } }) => {
  const bytes = await sharp(path).resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } });
};
