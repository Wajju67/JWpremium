import * as jose from 'jose';

const JWKS = jose.createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
);

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  name: string;
  idToken: string;
}

export class HttpError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function verifyFirebaseIdToken(
  request: Request,
  projectId: string
): Promise<VerifiedFirebaseUser> {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new HttpError(401, 'Missing Authorization token.');
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    throw new HttpError(401, 'Missing Authorization token.');
  }

  try {
    const { payload } = await jose.jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    if (!uid) {
      throw new HttpError(401, 'Invalid user token.');
    }
    return {
      uid,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: typeof payload.name === 'string' ? payload.name : '',
      idToken,
    };
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(
      401,
      err instanceof Error ? err.message : 'Invalid or expired auth token.'
    );
  }
}

interface ServiceAccountKey {
  client_email: string;
  private_key: string;
  project_id?: string;
  token_uri?: string;
}

let cachedAccessToken: { token: string; expiresAtMs: number; clientEmail: string } | null = null;

export async function getServiceAccountAccessToken(
  rawServiceAccountJson: string
): Promise<{ accessToken: string; projectId?: string }> {
  let sa: ServiceAccountKey;
  try {
    sa = JSON.parse(rawServiceAccountJson) as ServiceAccountKey;
  } catch {
    throw new HttpError(500, 'Invalid FIREBASE_SERVICE_ACCOUNT_JSON secret format.');
  }

  if (!sa?.client_email || !sa?.private_key) {
    throw new HttpError(500, 'Service account JSON is missing client_email or private_key.');
  }

  const now = Date.now();
  if (
    cachedAccessToken &&
    cachedAccessToken.clientEmail === sa.client_email &&
    cachedAccessToken.expiresAtMs - 60_000 > now
  ) {
    return { accessToken: cachedAccessToken.token, projectId: sa.project_id };
  }

  const tokenUri = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const privateKey = await jose.importPKCS8(sa.private_key, 'RS256');
  const assertion = await new jose.SignJWT({
    scope: 'https://www.googleapis.com/auth/datastore',
  })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(sa.client_email)
    .setSubject(sa.client_email)
    .setAudience(tokenUri)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);

  const tokenRes = await fetch(tokenUri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  });

  if (!tokenRes.ok) {
    throw new HttpError(502, 'Failed to obtain Google service account access token.');
  }

  const tokenJson = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!tokenJson.access_token) {
    throw new HttpError(502, 'Service account token response missing access_token.');
  }

  cachedAccessToken = {
    token: tokenJson.access_token,
    expiresAtMs: now + Math.max(60, Number(tokenJson.expires_in || 3600)) * 1000,
    clientEmail: sa.client_email,
  };

  return { accessToken: tokenJson.access_token, projectId: sa.project_id };
}

export type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return val.booleanValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((entry) => decodeFirestoreValue(entry));
  }
  if ('mapValue' in val) {
    return decodeFirestoreFields(val.mapValue.fields || {});
  }
  return undefined;
}

export function decodeFirestoreFields(
  fields: Record<string, FirestoreValue>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

export function encodeFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return { doubleValue: 0 };
    }
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map((entry) => encodeFirestoreValue(entry)),
      },
    };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = encodeFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}
