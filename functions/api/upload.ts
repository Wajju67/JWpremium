import * as jose from 'jose';

interface Env {
  JW_MEDIA?: R2Bucket;
  FIREBASE_PROJECT_ID?: string;
  PUBLIC_MEDIA_BASE_URL?: string;
}

const JWKS = jose.createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

interface DetectedImage {
  mime: 'image/webp' | 'image/jpeg' | 'image/png';
  ext: 'webp' | 'jpg' | 'png';
}

function detectImageMagicBytes(bytes: Uint8Array): DetectedImage | null {
  if (bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: 'png' };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { mime: 'image/webp', ext: 'webp' };
  }

  return null;
}

async function checkFirebaseAdmin(
  projectId: string,
  uid: string,
  idToken: string
): Promise<'admin' | 'denied' | 'error'> {
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/(default)/documents/admins/${encodeURIComponent(uid)}`;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) return 'admin';
    if (res.status === 403 || res.status === 404 || res.status === 401) return 'denied';
    return 'error';
  } catch {
    return 'error';
  }
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.JW_MEDIA) {
    return Response.json(
      {
        code: 'r2-not-configured',
        error: 'Cloudflare R2 binding JW_MEDIA is not configured.',
      },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return Response.json({ error: 'Missing Authorization token.' }, { status: 401 });
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  const projectId = env.FIREBASE_PROJECT_ID || 'jwpremium-67b0b';

  let uid: string | undefined;
  try {
    const { payload } = await jose.jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    uid = payload.sub;
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Invalid or expired auth token.' },
      { status: 401 }
    );
  }
  if (!uid) {
    return Response.json({ error: 'Invalid user token.' }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: 'Invalid multipart form data.' }, { status: 400 });
  }

  const folder = String(formData.get('folder') || '');
  const file = formData.get('file');

  if (!['products', 'hero', 'avatars'].includes(folder)) {
    return Response.json({ error: 'Invalid upload folder.' }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return Response.json({ error: 'Missing image file.' }, { status: 400 });
  }

  const maxBytes = folder === 'avatars' ? 2 * 1024 * 1024 : 5 * 1024 * 1024;
  if (file.size <= 0 || file.size > maxBytes) {
    return Response.json({ error: 'File size exceeds allowed limit.' }, { status: 400 });
  }

  const buffer = await file.arrayBuffer();
  const detected = detectImageMagicBytes(new Uint8Array(buffer));
  if (!detected) {
    return Response.json(
      { error: 'Only valid WebP, JPEG, and PNG images are allowed.' },
      { status: 400 }
    );
  }

  if (folder === 'products' || folder === 'hero') {
    const adminCheck = await checkFirebaseAdmin(projectId, uid, idToken);
    if (adminCheck === 'denied') {
      return Response.json(
        { error: 'Admin access required to upload catalog or hero media.' },
        { status: 403 }
      );
    }
    if (adminCheck === 'error') {
      return Response.json(
        { error: 'Could not verify admin privileges with Firestore.' },
        { status: 502 }
      );
    }
  }

  try {
    const key =
      folder === 'avatars'
        ? `avatars/${uid}/avatar`
        : `${folder}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${detected.ext}`;

    await env.JW_MEDIA.put(key, buffer, {
      httpMetadata: {
        contentType: detected.mime,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });

    const base = env.PUBLIC_MEDIA_BASE_URL
      ? env.PUBLIC_MEDIA_BASE_URL.replace(/\/+$/, '')
      : `${new URL(request.url).origin}/media`;
    const url =
      folder === 'avatars' ? `${base}/${key}?v=${Date.now()}` : `${base}/${key}`;

    return Response.json({ url, key }, { status: 200 });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : 'Storage upload failed.' },
      { status: 500 }
    );
  }
};
