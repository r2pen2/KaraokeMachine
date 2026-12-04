import type { Filament } from './models/filament';
import type { Product } from './models/product';

/**
 * The app's data calls. They go to /api/db, which reads and writes Firestore on the server as the joed.dev
 * signed-in user (lib/server/). The `uid` parameters are kept for the callers but ignored: the server decides
 * whose data it is.
 */

export type AppUserDoc = {
  uid: string;
  filaments: string[];
  products?: string[];
  orders?: string[];
};

export class ApiError extends Error {
  constructor(message: string, public status: number, public notConfigured = false) {
    super(message);
  }
}

async function call<T>(op: string, args: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch('/api/db', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify({ op, ...args }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(body.error || `Request failed (${res.status})`, res.status, Boolean(body.notConfigured));
  }
  return body.result as T;
}

export type Me = { uid: string; email: string; displayName: string };

export const fetchMe = () => call<Me>('me');

export async function readUser(_uid?: string): Promise<AppUserDoc | null> {
  return call<AppUserDoc | null>('readUser');
}

// Filaments
export async function appendUserFilament(_uid: string, filamentId: string): Promise<void> {
  await call('append', { kind: 'filaments', id: filamentId });
}

export async function createFilamentDoc(filament: Omit<Filament, 'id'>): Promise<string> {
  return call<string>('create', { kind: 'filaments', data: filament });
}

export async function getFilamentsByIds(ids: string[]): Promise<Filament[]> {
  return ids.length ? call<Filament[]>('list', { kind: 'filaments', ids }) : [];
}

export async function updateFilamentOwnedCount(id: string, numSpoolsOwned: number): Promise<void> {
  await call('update', { kind: 'filaments', id, data: { numSpoolsOwned } });
}

export async function hideFilament(id: string): Promise<void> {
  await call('update', { kind: 'filaments', id, data: { hidden: true } });
}

export async function updateFilamentDoc(id: string, updates: Partial<Filament>): Promise<void> {
  await call('update', { kind: 'filaments', id, data: updates });
}

// Products
export async function appendUserProduct(_uid: string, productId: string): Promise<void> {
  await call('append', { kind: 'products', id: productId });
}

export async function createProductDoc(product: Omit<Product, 'id'>): Promise<string> {
  return call<string>('create', { kind: 'products', data: product });
}

export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  return ids.length ? call<Product[]>('list', { kind: 'products', ids }) : [];
}

export async function updateProductDoc(id: string, updates: Partial<Product>): Promise<void> {
  await call('update', { kind: 'products', id, data: updates });
}

// Orders
export async function appendUserOrder(_uid: string, orderId: string): Promise<void> {
  await call('append', { kind: 'orders', id: orderId });
}

export async function createOrderDoc(order: any): Promise<string> {
  return call<string>('create', { kind: 'orders', data: order });
}

export async function getOrdersByIds(ids: string[]): Promise<any[]> {
  return ids.length ? call<any[]>('list', { kind: 'orders', ids }) : [];
}

export async function updateOrderDoc(id: string, updates: any): Promise<void> {
  await call('update', { kind: 'orders', id, data: updates });
}

export async function hideOrder(id: string): Promise<void> {
  await call('update', { kind: 'orders', id, data: { hidden: true } });
}
