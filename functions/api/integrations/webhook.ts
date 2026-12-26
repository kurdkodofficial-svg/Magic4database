type Context = { request: Request };

export async function onRequestPost({ request }: Context): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  return Response.json({
    received: true,
    timestamp: new Date().toISOString(),
    event: 'MAGIC_RECORD_CREATED_OR_UPDATED',
    integrationPlatform: request.headers.get('x-platform') || 'Zapier/n8n/Make',
    payloadSize: JSON.stringify(payload).length,
    status: 'Dispatch simulation completed'
  });
}
