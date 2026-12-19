interface Env {
  JW_MEDIA?: R2Bucket;
}

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  if (!env.JW_MEDIA) {
    return new Response('Media storage not configured', { status: 503 });
  }

  const rawPath = params.path;
  const segments = Array.isArray(rawPath) ? rawPath : [rawPath].filter(Boolean);
  const key = segments.join('/');
  if (!key || key.includes('..') || key.startsWith('/')) {
    return new Response('Not found', { status: 404 });
  }

  const object = await env.JW_MEDIA.get(key);
  if (!object) {
    return new Response('Not found', { status: 404 });
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('etag', object.httpEtag);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('content-security-policy', "default-src 'none'");
  if (!headers.has('cache-control')) {
    headers.set('cache-control', 'public, max-age=31536000, immutable');
  }
  return new Response(object.body, { headers });
};
