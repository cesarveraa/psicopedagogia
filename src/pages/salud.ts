import type { APIRoute } from 'astro';
import { traer } from '../servidor/psico';

export const GET: APIRoute = async () => { await traer('/frases'); return new Response('bien'); };
