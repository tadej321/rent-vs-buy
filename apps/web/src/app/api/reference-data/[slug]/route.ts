import type { NextRequest } from 'next/server';
import { getReferenceData } from '@/server/reference-data';

export async function GET(
  _req: NextRequest,
  _ctx: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const data = await getReferenceData();
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
