import fs from "fs";
import path from "path";
import type {
  Database,
  Guest,
  InviteEvent,
  Payment,
  SocialPost,
} from "@/lib/types";
import { seedDatabase } from "@/lib/seed";
import { matchesSlug, normalizeEvent } from "@/lib/eventRevision";

const DEFAULT_PATH = path.join(process.cwd(), "data", "db.json");

let memory: Database | null = null;
let memoryMtimeMs = -1;
let filePath = DEFAULT_PATH;
let persistToDisk = true;

export function configureMemoryStore(options: { filePath?: string; persist?: boolean } = {}) {
  filePath = options.filePath ?? DEFAULT_PATH;
  persistToDisk = options.persist ?? true;
  memory = null;
  memoryMtimeMs = -1;
}

export function emptyDb(): Database {
  return { events: [], guests: [], payments: [], socialPosts: [] };
}

function readDb(): Database {
  if (persistToDisk) {
    try {
      if (fs.existsSync(filePath)) {
        const mtimeMs = fs.statSync(filePath).mtimeMs;
        if (memory && mtimeMs === memoryMtimeMs) return memory;
        const raw = fs.readFileSync(filePath, "utf8");
        memory = JSON.parse(raw) as Database;
        memoryMtimeMs = mtimeMs;
        return memory;
      }
    } catch {
      // fall through to seed
    }
    memory = seedDatabase();
    writeDb(memory);
    return memory;
  }
  if (memory) return memory;
  memory = seedDatabase();
  return memory;
}

function writeDb(db: Database) {
  memory = db;
  if (!persistToDisk) return;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(db, null, 2));
  memoryMtimeMs = fs.statSync(filePath).mtimeMs;
}

function normalizeGuest(guest: Guest): Guest {
  return {
    ...guest,
    songSuggestion: guest.songSuggestion ?? "",
    dietary: guest.dietary ?? "",
    message: guest.message ?? "",
  };
}

export const memoryStore = {
  getDb(): Database {
    return structuredClone(readDb());
  },

  resetStore(db: Database = seedDatabase()) {
    writeDb(db);
  },

  async listEvents(): Promise<InviteEvent[]> {
    return readDb().events.map(normalizeEvent);
  },

  async getActiveEvent(): Promise<InviteEvent | undefined> {
    const event = readDb().events[0];
    return event ? normalizeEvent(event) : undefined;
  },

  async listEventsByOwner(ownerId: string): Promise<InviteEvent[]> {
    return readDb()
      .events.filter((e) => e.ownerId === ownerId)
      .map(normalizeEvent);
  },

  async claimUnownedEvent(eventId: string, ownerId: string): Promise<InviteEvent | undefined> {
    const db = readDb();
    const idx = db.events.findIndex((e) => e.id === eventId);
    if (idx < 0) return undefined;
    const current = db.events[idx];
    if (current.ownerId) return undefined;
    const next = normalizeEvent({
      ...current,
      ownerId,
      updatedAt: new Date().toISOString(),
    });
    db.events[idx] = next;
    writeDb(db);
    return next;
  },

  async getEvent(id: string): Promise<InviteEvent | undefined> {
    const event = readDb().events.find((e) => e.id === id);
    return event ? normalizeEvent(event) : undefined;
  },

  async getEventBySlug(slug: string): Promise<InviteEvent | undefined> {
    const event = readDb().events.find((e) => matchesSlug(e, slug));
    return event ? normalizeEvent(event) : undefined;
  },

  async upsertEvent(event: InviteEvent): Promise<InviteEvent> {
    const db = readDb();
    const idx = db.events.findIndex((e) => e.id === event.id);
    const next = normalizeEvent({ ...event, updatedAt: new Date().toISOString() });
    if (idx >= 0) db.events.splice(idx, 1);
    db.events.unshift(next);
    writeDb(db);
    return next;
  },

  async listGuests(eventId: string): Promise<Guest[]> {
    return readDb()
      .guests.filter((g) => g.eventId === eventId)
      .map(normalizeGuest);
  },

  async getGuestByToken(token: string): Promise<Guest | undefined> {
    const guest = readDb().guests.find((g) => g.token === token);
    return guest ? normalizeGuest(guest) : undefined;
  },

  async upsertGuest(guest: Guest): Promise<Guest> {
    const db = readDb();
    const next = normalizeGuest(guest);
    const idx = db.guests.findIndex((g) => g.id === next.id);
    if (idx >= 0) db.guests[idx] = next;
    else db.guests.push(next);
    writeDb(db);
    return next;
  },

  async listPayments(eventId: string): Promise<Payment[]> {
    return readDb().payments.filter((p) => p.eventId === eventId);
  },

  async addPayment(payment: Payment): Promise<Payment> {
    const db = readDb();
    db.payments.unshift(payment);
    writeDb(db);
    return payment;
  },

  async upsertPayment(payment: Payment): Promise<Payment> {
    const db = readDb();
    const idx = db.payments.findIndex((p) => p.id === payment.id);
    if (idx >= 0) db.payments[idx] = payment;
    else db.payments.unshift(payment);
    writeDb(db);
    return payment;
  },

  async getPayment(id: string): Promise<Payment | undefined> {
    return readDb().payments.find((p) => p.id === id);
  },

  async getPaymentByExternalReference(
    externalReference: string,
  ): Promise<Payment | undefined> {
    return readDb().payments.find(
      (p) => p.externalReference === externalReference || p.id === externalReference,
    );
  },

  async getPaymentByMpPaymentId(mpPaymentId: string): Promise<Payment | undefined> {
    return readDb().payments.find((p) => p.mpPaymentId === mpPaymentId);
  },

  async listSocialPosts(eventId: string): Promise<SocialPost[]> {
    return readDb()
      .socialPosts.filter((p) => p.eventId === eventId)
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  },

  async upsertSocialPost(post: SocialPost): Promise<SocialPost> {
    const db = readDb();
    const idx = db.socialPosts.findIndex((p) => p.id === post.id);
    if (idx >= 0) db.socialPosts[idx] = post;
    else db.socialPosts.push(post);
    writeDb(db);
    return post;
  },

  replaceDb(mutator: (db: Database) => void) {
    const db = readDb();
    mutator(db);
    writeDb(db);
  },

  emptyDb,
};
