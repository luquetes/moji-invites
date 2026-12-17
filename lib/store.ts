import type {
  Database,
  Guest,
  InviteEvent,
  Payment,
  SocialPost,
} from "./types";
import { seedDatabase } from "./seed";
import { isSupabaseConfigured } from "./supabase/admin";
import { configureMemoryStore, memoryStore } from "./store/memory";
import { supabaseStore } from "./store/supabase";

/** When true, force the in-memory/fs backend (Vitest). */
let forceMemory = false;

function supabaseBackendEnabled(): boolean {
  return !forceMemory && isSupabaseConfigured();
}

function backend() {
  return supabaseBackendEnabled() ? supabaseStore : memoryStore;
}

export function configureStore(options: { filePath?: string; persist?: boolean } = {}) {
  forceMemory = true;
  configureMemoryStore(options);
}

export function getDb(): Database {
  if (supabaseBackendEnabled()) {
    throw new Error("getDb() is only available with the memory/fs store");
  }
  return memoryStore.getDb();
}

export function resetStore(db: Database = seedDatabase()) {
  forceMemory = true;
  memoryStore.resetStore(db);
}

export async function listEvents(): Promise<InviteEvent[]> {
  return backend().listEvents();
}

export async function getActiveEvent(): Promise<InviteEvent | undefined> {
  return backend().getActiveEvent();
}

export async function listEventsByOwner(ownerId: string): Promise<InviteEvent[]> {
  return backend().listEventsByOwner(ownerId);
}

export async function claimUnownedEvent(
  eventId: string,
  ownerId: string,
): Promise<InviteEvent | undefined> {
  return backend().claimUnownedEvent(eventId, ownerId);
}

export async function getEvent(id: string): Promise<InviteEvent | undefined> {
  return backend().getEvent(id);
}

export async function getEventBySlug(slug: string): Promise<InviteEvent | undefined> {
  return backend().getEventBySlug(slug);
}

export async function upsertEvent(event: InviteEvent): Promise<InviteEvent> {
  return backend().upsertEvent(event);
}

export async function listGuests(eventId: string): Promise<Guest[]> {
  return backend().listGuests(eventId);
}

export async function getGuestByToken(token: string): Promise<Guest | undefined> {
  return backend().getGuestByToken(token);
}

export async function upsertGuest(guest: Guest): Promise<Guest> {
  return backend().upsertGuest(guest);
}

export async function listPayments(eventId: string): Promise<Payment[]> {
  return backend().listPayments(eventId);
}

export async function addPayment(payment: Payment): Promise<Payment> {
  return backend().addPayment(payment);
}

export async function upsertPayment(payment: Payment): Promise<Payment> {
  return backend().upsertPayment(payment);
}

export async function getPayment(id: string): Promise<Payment | undefined> {
  return backend().getPayment(id);
}

export async function getPaymentByExternalReference(
  externalReference: string,
): Promise<Payment | undefined> {
  return backend().getPaymentByExternalReference(externalReference);
}

export async function getPaymentByMpPaymentId(
  mpPaymentId: string,
): Promise<Payment | undefined> {
  return backend().getPaymentByMpPaymentId(mpPaymentId);
}

export async function listSocialPosts(eventId: string): Promise<SocialPost[]> {
  return backend().listSocialPosts(eventId);
}

export async function upsertSocialPost(post: SocialPost): Promise<SocialPost> {
  return backend().upsertSocialPost(post);
}

export function replaceDb(mutator: (db: Database) => void) {
  if (supabaseBackendEnabled()) {
    throw new Error("replaceDb() is only available with the memory/fs store");
  }
  memoryStore.replaceDb(mutator);
}

export { emptyDb } from "./store/memory";
