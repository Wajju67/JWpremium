import { PAIRINGS, STARTER_PRODUCTS } from '../../src/data/starterProducts';
import { isValidIndianPinCode, isValidPhoneNumber } from '../../src/lib/addresses';
import { buildAuthoritativeOrder, type RequestedOrderLine } from '../../src/lib/order';
import {
  DEFAULT_PAYMENT_SETTINGS,
  sanitizePaymentSettings,
  validateCheckoutPayment,
} from '../../src/lib/payment';
import { clampString } from '../../src/lib/pricing';
import type { PaymentSettings, Product, ShippingAddress, StockStatus } from '../../src/types';
import {
  decodeFirestoreFields,
  encodeFirestoreValue,
  getServiceAccountAccessToken,
  HttpError,
  verifyFirebaseIdToken,
  type FirestoreValue,
} from '../_lib/firebaseRest';

interface Env {
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
}

const ORDER_ID_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function generateOrderId(): string {
  const random = new Uint8Array(20);
  crypto.getRandomValues(random);
  let out = '';
  for (let i = 0; i < random.length; i += 1) {
    out += ORDER_ID_ALPHABET[random[i] % ORDER_ID_ALPHABET.length];
  }
  return out;
}

function normalizeStockStatus(status: unknown, stockCount: number): StockStatus {
  if (status === 'out_of_stock' || status === 'low_stock' || status === 'in_stock') {
    return status;
  }
  return stockCount <= 0 ? 'out_of_stock' : 'in_stock';
}

function mapRestProductDoc(docId: string, raw: Record<string, unknown>): Product {
  const stockCount = typeof raw.stockCount === 'number' ? raw.stockCount : 12;
  const variants =
    Array.isArray(raw.variants) && raw.variants.length > 0
      ? raw.variants.map((v) => String(v))
      : ['Standard'];

  const rawVariantPrices =
    raw.variantPrices && typeof raw.variantPrices === 'object'
      ? (raw.variantPrices as Record<string, unknown>)
      : {};
  const variantPrices: Record<string, number> = {};
  for (const variant of variants) {
    const val = Number(rawVariantPrices[variant]);
    if (Number.isFinite(val) && val >= 0) {
      variantPrices[variant] = val;
    }
  }

  const images = Array.isArray(raw.images)
    ? raw.images.map((src) => String(src)).filter(Boolean)
    : [];
  const primaryImage = String(raw.image || images[0] || 'images/jw-jacket-1.webp');

  return {
    id: String(raw.id || docId),
    category: raw.category === 'watches' ? 'watches' : 'jackets',
    categoryLabel: String(
      raw.categoryLabel || (raw.category === 'watches' ? 'Watch' : 'Jacket')
    ),
    badge: String(raw.badge || ''),
    name: String(raw.name || 'Untitled Piece'),
    subtitle: String(raw.subtitle || ''),
    price: Number(raw.price || 0),
    variantPrices,
    stockStatus: normalizeStockStatus(raw.stockStatus, stockCount),
    stockCount,
    image: primaryImage,
    images: images.length > 0 ? images : [primaryImage],
    variants,
    variantLabel: String(raw.variantLabel || 'Select Option'),
    description: String(raw.description || ''),
    highlights: Array.isArray(raw.highlights)
      ? raw.highlights.map((h) => String(h))
      : [],
    sortOrder: typeof raw.sortOrder === 'number' ? raw.sortOrder : 0,
  };
}

function validateShippingAddress(raw: unknown): ShippingAddress {
  if (!raw || typeof raw !== 'object') {
    throw new HttpError(400, 'Shipping address is required.');
  }
  const input = raw as Record<string, unknown>;
  const address: ShippingAddress = {
    fullName: clampString(input.fullName, 120),
    phone: clampString(input.phone, 30),
    street: clampString(input.street, 250),
    city: clampString(input.city, 100),
    state: clampString(input.state, 100),
    postalCode: clampString(input.postalCode, 20),
  };

  if (
    !address.fullName ||
    !address.phone ||
    !address.street ||
    !address.city ||
    !address.state ||
    !address.postalCode
  ) {
    throw new HttpError(400, 'Please fill in all required shipping address fields.');
  }

  if (!isValidPhoneNumber(address.phone)) {
    throw new HttpError(400, 'Please enter a valid phone number (10–15 digits).');
  }

  if (!isValidIndianPinCode(address.postalCode)) {
    throw new HttpError(400, 'Please enter a valid 6-digit Indian PIN code.');
  }

  return address;
}

async function firestoreFetch(
  accessToken: string,
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(init.headers || {}),
    },
  });
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return Response.json(
      {
        code: 'orders-server-not-configured',
        error:
          'Server-side order processing is not configured (FIREBASE_SERVICE_ACCOUNT_JSON missing).',
      },
      { status: 503 }
    );
  }

  const configuredProjectId = env.FIREBASE_PROJECT_ID || 'jwpremium-67b0b';

  let verifiedUser;
  try {
    verifiedUser = await verifyFirebaseIdToken(request, configuredProjectId);
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 401;
    return Response.json(
      { error: err instanceof Error ? err.message : 'Authentication required.' },
      { status }
    );
  }

  let body: {
    shippingAddress?: unknown;
    items?: unknown;
    expectedSubtotal?: unknown;
    paymentMethod?: unknown;
    paymentUtr?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  let cleanAddress: ShippingAddress;
  try {
    cleanAddress = validateShippingAddress(body?.shippingAddress);
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 400;
    return Response.json(
      { error: err instanceof Error ? err.message : 'Invalid shipping address.' },
      { status }
    );
  }

  const requestedItemsRaw = Array.isArray(body?.items) ? body.items : [];
  const requestedItems: RequestedOrderLine[] = requestedItemsRaw
    .filter((entry) => entry && typeof entry === 'object')
    .slice(0, 50)
    .map((entry) => {
      const rec = entry as Record<string, unknown>;
      return {
        id: clampString(rec.id, 80),
        variant: clampString(rec.variant, 60) || 'Standard',
        qty: Math.floor(Number(rec.qty)),
      };
    })
    .filter((entry) => entry.id.length > 0 && Number.isFinite(entry.qty) && entry.qty > 0);

  if (requestedItems.length === 0) {
    return Response.json(
      { error: 'Your shopping bag is empty. Please add at least one item before placing an order.' },
      { status: 400 }
    );
  }

  if (body?.paymentMethod !== 'upi' && body?.paymentMethod !== 'cod') {
    return Response.json(
      { error: 'Please select a valid payment method (UPI or Cash on Delivery).' },
      { status: 400 }
    );
  }

  const expectedSubtotal =
    typeof body?.expectedSubtotal === 'number' && Number.isFinite(body.expectedSubtotal)
      ? body.expectedSubtotal
      : undefined;

  try {
    const { accessToken, projectId: saProjectId } = await getServiceAccountAccessToken(
      env.FIREBASE_SERVICE_ACCOUNT_JSON
    );
    const projectId = env.FIREBASE_PROJECT_ID || saProjectId || configuredProjectId;
    const dbBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/(default)`;

    // Check whether catalog has been seeded in Firestore
    const probeRes = await firestoreFetch(
      accessToken,
      `${dbBase}/documents/products?pageSize=1&mask.fieldPaths=id`
    );
    if (!probeRes.ok) {
      return Response.json(
        { error: 'Could not query catalog availability in Firestore.' },
        { status: 502 }
      );
    }
    const probeJson = (await probeRes.json()) as { documents?: unknown[] };
    const hasLiveCatalog = Array.isArray(probeJson.documents) && probeJson.documents.length > 0;

    const distinctProductIds = Array.from(new Set(requestedItems.map((i) => i.id)));
    const userDocPath = `projects/${projectId}/databases/(default)/documents/users/${verifiedUser.uid}`;
    const paymentDocPath = `projects/${projectId}/databases/(default)/documents/siteContent/payment`;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const beginRes = await firestoreFetch(accessToken, `${dbBase}/documents:beginTransaction`, {
        method: 'POST',
        body: JSON.stringify({ options: { readWrite: {} } }),
      });
      if (!beginRes.ok) {
        return Response.json(
          { error: 'Failed to start checkout transaction.' },
          { status: 502 }
        );
      }
      const { transaction } = (await beginRes.json()) as { transaction?: string };
      if (!transaction) {
        return Response.json(
          { error: 'Firestore did not return a transaction handle.' },
          { status: 502 }
        );
      }

      const rollback = () =>
        firestoreFetch(accessToken, `${dbBase}/documents:rollback`, {
          method: 'POST',
          body: JSON.stringify({ transaction }),
        }).catch(() => undefined);

      try {
        const docPathsToRead = hasLiveCatalog
          ? [
              ...distinctProductIds.map(
                (id) => `projects/${projectId}/databases/(default)/documents/products/${id}`
              ),
              userDocPath,
              paymentDocPath,
            ]
          : [userDocPath, paymentDocPath];

        const batchGetRes = await firestoreFetch(accessToken, `${dbBase}/documents:batchGet`, {
          method: 'POST',
          body: JSON.stringify({
            documents: docPathsToRead,
            transaction,
          }),
        });
        if (!batchGetRes.ok) {
          await rollback();
          return Response.json(
            { error: 'Failed to read catalog inventory for verification.' },
            { status: 502 }
          );
        }

        const batchResults = (await batchGetRes.json()) as Array<{
          found?: { name: string; fields?: Record<string, FirestoreValue> };
          missing?: string;
        }>;

        const catalogById = new Map<string, Product>();
        let userDocExists = false;
        let userDocName = '';
        let paymentSettings: PaymentSettings = { ...DEFAULT_PAYMENT_SETTINGS };

        for (const entry of batchResults) {
          if (!entry.found) continue;
          const docPath = entry.found.name;
          if (docPath === userDocPath) {
            userDocExists = true;
          } else if (docPath === paymentDocPath) {
            const decodedPayment = decodeFirestoreFields(entry.found.fields || {});
            paymentSettings = sanitizePaymentSettings(
              decodedPayment as Partial<PaymentSettings>
            );
          } else {
            const parts = docPath.split('/');
            const prodId = parts[parts.length - 1];
            const decoded = decodeFirestoreFields(entry.found.fields || {});
            if (docPath.endsWith(`/products/${prodId}`)) {
              catalogById.set(prodId, mapRestProductDoc(prodId, decoded));
            }
          }
        }

        if (userDocExists) {
          const userEntry = batchResults.find((e) => e.found?.name === userDocPath);
          if (userEntry?.found?.fields) {
            const decodedUser = decodeFirestoreFields(userEntry.found.fields);
            if (typeof decodedUser.displayName === 'string') {
              userDocName = decodedUser.displayName;
            }
          }
        }

        if (!hasLiveCatalog) {
          for (const starter of STARTER_PRODUCTS) {
            catalogById.set(starter.id, starter);
          }
        }

        const authoritative = buildAuthoritativeOrder(
          requestedItems,
          catalogById,
          PAIRINGS,
          {
            deductStock: hasLiveCatalog,
          }
        );

        const validatedPayment = validateCheckoutPayment(
          body.paymentMethod,
          body.paymentUtr,
          authoritative.subtotal,
          paymentSettings
        );

        if (
          expectedSubtotal !== undefined &&
          Math.abs(validatedPayment.payableTotal - expectedSubtotal) > 0.01
        ) {
          throw new HttpError(
            409,
            'Order total or payment fee changed while you were checking out. Please review your bag and try again.'
          );
        }

        const nowIso = new Date().toISOString();
        const orderId = generateOrderId();
        const orderDocPath = `projects/${projectId}/databases/(default)/documents/orders/${orderId}`;
        const customerEmail = clampString(verifiedUser.email, 200);
        if (!customerEmail) {
          await rollback();
          return Response.json(
            { error: 'An account email address is required to place an order.' },
            { status: 400 }
          );
        }

        const customerName =
          clampString(userDocName || verifiedUser.name || cleanAddress.fullName, 120) ||
          cleanAddress.fullName;

        const writes: Array<Record<string, unknown>> = [];

        for (const update of authoritative.stockUpdates) {
          writes.push({
            update: {
              name: `projects/${projectId}/databases/(default)/documents/products/${update.id}`,
              fields: {
                stockCount: { integerValue: String(update.stockCount) },
                stockStatus: { stringValue: update.stockStatus },
                updatedAt: { timestampValue: nowIso },
              },
            },
            updateMask: {
              fieldPaths: ['stockCount', 'stockStatus', 'updatedAt'],
            },
            currentDocument: { exists: true },
          });
        }

        const orderFields: Record<string, FirestoreValue> = {
          userId: { stringValue: verifiedUser.uid },
          customerName: { stringValue: customerName },
          customerEmail: { stringValue: customerEmail },
          shippingAddress: encodeFirestoreValue(cleanAddress),
          items: encodeFirestoreValue(authoritative.items),
          subtotal: encodeFirestoreValue(validatedPayment.payableTotal),
          currency: { stringValue: 'INR' },
          status: { stringValue: 'placed' },
          paymentMethod: { stringValue: validatedPayment.paymentMethod },
          paymentStatus: { stringValue: validatedPayment.paymentStatus },
          codFee: encodeFirestoreValue(validatedPayment.codFee),
          createdAt: { timestampValue: nowIso },
        };

        if (validatedPayment.paymentUtr) {
          orderFields.paymentUtr = { stringValue: validatedPayment.paymentUtr };
        }
        if (validatedPayment.paymentUpiId) {
          orderFields.paymentUpiId = { stringValue: validatedPayment.paymentUpiId };
        }

        writes.push({
          update: {
            name: orderDocPath,
            fields: orderFields,
          },
          currentDocument: { exists: false },
        });

        if (userDocExists) {
          writes.push({
            update: {
              name: userDocPath,
              fields: {
                cart: { arrayValue: {} },
                updatedAt: { timestampValue: nowIso },
              },
            },
            updateMask: {
              fieldPaths: ['cart', 'updatedAt'],
            },
            currentDocument: { exists: true },
          });
        }

        const commitRes = await firestoreFetch(accessToken, `${dbBase}/documents:commit`, {
          method: 'POST',
          body: JSON.stringify({ transaction, writes }),
        });

        if (commitRes.ok) {
          return Response.json(
            {
              orderId,
              items: authoritative.items,
              subtotal: validatedPayment.payableTotal,
              codFee: validatedPayment.codFee,
              currency: 'INR',
              status: 'placed',
              paymentMethod: validatedPayment.paymentMethod,
              paymentStatus: validatedPayment.paymentStatus,
              ...(validatedPayment.paymentUtr ? { paymentUtr: validatedPayment.paymentUtr } : {}),
            },
            { status: 200 }
          );
        }

        // Retry on transaction contention (409 ABORTED)
        if (commitRes.status === 409 && attempt < 2) {
          continue;
        }

        const errText = await commitRes.text().catch(() => '');
        return Response.json(
          { error: errText || 'Could not commit order transaction.' },
          { status: commitRes.status === 409 ? 409 : 502 }
        );
      } catch (err) {
        await rollback();
        const message = err instanceof Error ? err.message : 'Order validation failed.';
        const status = err instanceof HttpError ? err.status : 400;
        return Response.json({ error: message }, { status });
      }
    }

    return Response.json(
      { error: 'Checkout encountered concurrent inventory updates. Please try again.' },
      { status: 409 }
    );
  } catch (err) {
    if (err instanceof HttpError) {
      return Response.json({ error: err.message, code: err.code }, { status: err.status });
    }
    return Response.json(
      { error: err instanceof Error ? err.message : 'Internal order processing error.' },
      { status: 500 }
    );
  }
};
