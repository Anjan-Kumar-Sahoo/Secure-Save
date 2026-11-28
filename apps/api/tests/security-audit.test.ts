import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

// In-memory mock database state for testing multi-user isolation
const dbState = vi.hoisted(() => ({
  cards: new Map<string, any>(),
  passwords: new Map<string, any>(),
  banks: new Map<string, any>(),
  collections: new Map<string, any>(),
  items: new Map<string, any>(),
}));

// Mock Card Model
vi.mock('../src/modules/cards/models/card-model', () => ({
  Card: {
    find: vi.fn(({ userId }: { userId: string }) => ({
      sort: vi.fn(() => ({
        lean: vi.fn(async () => Array.from(dbState.cards.values()).filter((c) => c.userId === userId)),
      })),
    })),
    create: vi.fn(async (card: any) => {
      const created = { ...card, _id: `card-${Date.now()}-${Math.random()}` };
      dbState.cards.set(created._id, created);
      return created;
    }),
    findOne: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const card = dbState.cards.get(_id);
      return card && card.userId === userId ? card : null;
    }),
    findOneAndUpdate: vi.fn(async ({ _id, userId }: { _id: string; userId: string }, update: any) => {
      const card = dbState.cards.get(_id);
      if (card && card.userId === userId) {
        const updated = { ...card, ...update };
        dbState.cards.set(_id, updated);
        return updated;
      }
      return null;
    }),
    findOneAndDelete: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const card = dbState.cards.get(_id);
      if (card && card.userId === userId) {
        dbState.cards.delete(_id);
        return card;
      }
      return null;
    }),
  },
}));

// Mock Password Model
vi.mock('../src/modules/passwords/models/password-model', () => ({
  PasswordEntry: {
    find: vi.fn(({ userId }: { userId: string }) => ({
      sort: vi.fn(() => ({
        lean: vi.fn(async () => Array.from(dbState.passwords.values()).filter((p) => p.userId === userId)),
      })),
    })),
    create: vi.fn(async (pwd: any) => {
      const created = { ...pwd, _id: `pwd-${Date.now()}-${Math.random()}` };
      dbState.passwords.set(created._id, created);
      return created;
    }),
    findOne: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const pwd = dbState.passwords.get(_id);
      return pwd && pwd.userId === userId ? pwd : null;
    }),
    findOneAndUpdate: vi.fn(async ({ _id, userId }: { _id: string; userId: string }, update: any) => {
      const pwd = dbState.passwords.get(_id);
      if (pwd && pwd.userId === userId) {
        const updated = { ...pwd, ...update };
        dbState.passwords.set(_id, updated);
        return updated;
      }
      return null;
    }),
    findOneAndDelete: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const pwd = dbState.passwords.get(_id);
      if (pwd && pwd.userId === userId) {
        dbState.passwords.delete(_id);
        return pwd;
      }
      return null;
    }),
  },
}));

// Mock Bank Model
vi.mock('../src/modules/bank/models/bank-model', () => ({
  BankDetail: {
    find: vi.fn(({ userId }: { userId: string }) => ({
      sort: vi.fn(() => ({
        lean: vi.fn(async () => Array.from(dbState.banks.values()).filter((b) => b.userId === userId)),
      })),
    })),
    create: vi.fn(async (bank: any) => {
      const created = { ...bank, linkedCardIds: [], _id: `bank-${Date.now()}-${Math.random()}` };
      dbState.banks.set(created._id, created);
      return created;
    }),
    findOne: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const bank = dbState.banks.get(_id);
      return bank && bank.userId === userId ? bank : null;
    }),
    findOneAndUpdate: vi.fn(async ({ _id, userId }: { _id: string; userId: string }, update: any) => {
      const bank = dbState.banks.get(_id);
      if (bank && bank.userId === userId) {
        if (update.$push?.linkedCardIds) {
          bank.linkedCardIds = bank.linkedCardIds || [];
          bank.linkedCardIds.push(update.$push.linkedCardIds);
        }
        if (update.$pull?.linkedCardIds) {
          bank.linkedCardIds = (bank.linkedCardIds || []).filter((cid: string) => cid !== update.$pull.linkedCardIds);
        }
        const updated = { ...bank, ...update };
        dbState.banks.set(_id, updated);
        return updated;
      }
      return null;
    }),
    findOneAndDelete: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const bank = dbState.banks.get(_id);
      if (bank && bank.userId === userId) {
        dbState.banks.delete(_id);
        return bank;
      }
      return null;
    }),
  },
}));

// Mock Collection and Item Models
vi.mock('../src/modules/collections/models/collection-model', () => ({
  Collection: {
    find: vi.fn(({ userId }: { userId: string }) => ({
      sort: vi.fn(() => ({
        lean: vi.fn(async () => Array.from(dbState.collections.values()).filter((c) => c.userId === userId)),
      })),
    })),
    create: vi.fn(async (col: any) => {
      const created = { ...col, _id: `col-${Date.now()}-${Math.random()}` };
      dbState.collections.set(created._id, created);
      return created;
    }),
    findOne: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const col = dbState.collections.get(_id);
      return col && col.userId === userId ? col : null;
    }),
    findOneAndUpdate: vi.fn(async ({ _id, userId }: { _id: string; userId: string }, update: any) => {
      const col = dbState.collections.get(_id);
      if (col && col.userId === userId) {
        const updated = { ...col, ...update };
        dbState.collections.set(_id, updated);
        return updated;
      }
      return null;
    }),
    findOneAndDelete: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const col = dbState.collections.get(_id);
      if (col && col.userId === userId) {
        dbState.collections.delete(_id);
        return col;
      }
      return null;
    }),
  },
  CollectionItem: {
    find: vi.fn(({ collectionId, userId }: { collectionId: string; userId: string }) => ({
      sort: vi.fn(async () => Array.from(dbState.items.values()).filter((it) => it.collectionId === collectionId && it.userId === userId)),
    })),
    create: vi.fn(async (item: any) => {
      const created = { ...item, _id: `item-${Date.now()}-${Math.random()}` };
      dbState.items.set(created._id, created);
      return created;
    }),
    findOne: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const item = dbState.items.get(_id);
      return item && item.userId === userId ? item : null;
    }),
    findOneAndUpdate: vi.fn(async ({ _id, userId }: { _id: string; userId: string }, update: any) => {
      const item = dbState.items.get(_id);
      if (item && item.userId === userId) {
        const updated = { ...item, ...update };
        dbState.items.set(_id, updated);
        return updated;
      }
      return null;
    }),
    findOneAndDelete: vi.fn(async ({ _id, userId }: { _id: string; userId: string }) => {
      const item = dbState.items.get(_id);
      if (item && item.userId === userId) {
        dbState.items.delete(_id);
        return item;
      }
      return null;
    }),
    deleteMany: vi.fn(async ({ collectionId, userId }: { collectionId: string; userId: string }) => {
      for (const [id, item] of dbState.items.entries()) {
        if (item.collectionId === collectionId && item.userId === userId) {
          dbState.items.delete(id);
        }
      }
      return { deletedCount: 1 };
    }),
  },
}));

process.env.JWT_SECRET = 'test-audit-secure-secret-key-min-32-chars';
const { getJwtSecret } = await import('../src/config/jwt');
const { default: apiApp } = await import('../src/app');
const { errorHandler } = await import('../src/middleware/error-handler');

const app = express();
app.use(express.json());
app.use(apiApp);
app.use(errorHandler);

const secret = getJwtSecret();
const tokenUserA = jwt.sign({ userId: 'user-A-id', email: 'userA@example.com' }, secret, { expiresIn: '1h' });
const tokenUserB = jwt.sign({ userId: 'user-B-id', email: 'userB@example.com' }, secret, { expiresIn: '1h' });

describe('Multi-User Practical Security Audit Suite', () => {
  beforeEach(() => {
    dbState.cards.clear();
    dbState.passwords.clear();
    dbState.banks.clear();
    dbState.collections.clear();
    dbState.items.clear();
  });

  describe('1. Unauthenticated & Invalid Token Access Controls', () => {
    it('rejects requests with missing Authorization header', async () => {
      const res = await request(app).get('/api/cards');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects requests with an invalid/tampered token', async () => {
      const res = await request(app)
        .get('/api/cards')
        .set('Authorization', 'Bearer invalid.tampered.jwttoken');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects requests with an expired token', async () => {
      const expiredToken = jwt.sign({ userId: 'user-A-id', email: 'userA@example.com' }, secret, { expiresIn: '-10s' });
      const res = await request(app)
        .get('/api/cards')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects requests with token signed by another key', async () => {
      const foreignToken = jwt.sign({ userId: 'user-A-id', email: 'userA@example.com' }, 'attacker-foreign-secret', { expiresIn: '1h' });
      const res = await request(app)
        .get('/api/cards')
        .set('Authorization', `Bearer ${foreignToken}`);
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('2. Cross-User Data Access & IDOR Controls (User A vs User B)', () => {
    it('User A can create and access their own card; User B receives 404', async () => {
      const createRes = await request(app)
        .post('/api/cards')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          title: "User A Chase Card",
          encryptedPayload: "encrypted-payload-user-A",
          encryptionVersion: "1",
        });
      expect(createRes.status).toBe(200);
      const cardAId = createRes.body.data.card._id;

      // User A can retrieve their own card
      const readSelf = await request(app)
        .get(`/api/cards/${cardAId}`)
        .set('Authorization', `Bearer ${tokenUserA}`);
      expect(readSelf.status).toBe(200);
      expect(readSelf.body.data.card.title).toBe("User A Chase Card");

      // User B attempts IDOR read -> MUST RETURN 404 NOT FOUND
      const idorRead = await request(app)
        .get(`/api/cards/${cardAId}`)
        .set('Authorization', `Bearer ${tokenUserB}`);
      expect(idorRead.status).toBe(404);
      expect(idorRead.body.success).toBe(false);
      expect(idorRead.body.code).toBe('NOT_FOUND');

      // User B list cards does NOT contain User A cards
      const listUserB = await request(app)
        .get('/api/cards')
        .set('Authorization', `Bearer ${tokenUserB}`);
      expect(listUserB.status).toBe(200);
      expect(listUserB.body.data.cards).toHaveLength(0);
    });

    it('User B cannot modify or overwrite User A card -> returns 404', async () => {
      const createRes = await request(app)
        .post('/api/cards')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          title: "User A Confidential Card",
          encryptedPayload: "encrypted-user-A-secret",
          encryptionVersion: "1",
        });
      const cardAId = createRes.body.data.card._id;

      const tamperRes = await request(app)
        .put(`/api/cards/${cardAId}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({
          title: "Hacked Card Title",
          encryptedPayload: "malicious-hacked-payload",
        });
      expect(tamperRes.status).toBe(404);
      expect(tamperRes.body.success).toBe(false);

      const verifyRes = await request(app)
        .get(`/api/cards/${cardAId}`)
        .set('Authorization', `Bearer ${tokenUserA}`);
      expect(verifyRes.body.data.card.title).toBe("User A Confidential Card");
      expect(verifyRes.body.data.card.encryptedPayload).toBe("encrypted-user-A-secret");
    });

    it('User B cannot delete User A card -> returns 404', async () => {
      const createRes = await request(app)
        .post('/api/cards')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          title: "User A Safe Card",
          encryptedPayload: "encrypted-data",
          encryptionVersion: "1",
        });
      const cardAId = createRes.body.data.card._id;

      const deleteRes = await request(app)
        .delete(`/api/cards/${cardAId}`)
        .set('Authorization', `Bearer ${tokenUserB}`);
      expect(deleteRes.status).toBe(404);

      const verifyRes = await request(app)
        .get(`/api/cards/${cardAId}`)
        .set('Authorization', `Bearer ${tokenUserA}`);
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.card._id).toBe(cardAId);
    });

    it('User B cannot access, modify, or delete User A passwords -> returns 404', async () => {
      const createRes = await request(app)
        .post('/api/passwords')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          encryptedPayload: "user-A-password-payload",
          encryptionVersion: "1",
        });
      const pwdAId = createRes.body.data.password._id;

      const readRes = await request(app)
        .get(`/api/passwords/${pwdAId}`)
        .set('Authorization', `Bearer ${tokenUserB}`);
      expect(readRes.status).toBe(404);

      const updateRes = await request(app)
        .put(`/api/passwords/${pwdAId}`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({ encryptedPayload: "tampered-payload" });
      expect(updateRes.status).toBe(404);

      const deleteRes = await request(app)
        .delete(`/api/passwords/${pwdAId}`)
        .set('Authorization', `Bearer ${tokenUserB}`);
      expect(deleteRes.status).toBe(404);
    });
  });

  describe('3. Collection & Parent Ownership Controls', () => {
    it('User B cannot create an item in User A collection (foreign collection ID rejected with 404)', async () => {
      // 1. User A creates collection
      const colRes = await request(app)
        .post('/api/collections')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ title: "User A Secrets", description: "Private collection" });
      expect(colRes.status).toBe(200);
      const colAId = colRes.body.data.collection._id;

      // 2. User B attempts to inject an item into User A collection -> MUST FAIL 404
      const rogueItemRes = await request(app)
        .post(`/api/collections/${colAId}/items`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({
          itemType: "file",
          title: "malicious_file.pdf",
          encryptedPayload: "payload",
          encryptionVersion: "1",
        });
      expect(rogueItemRes.status).toBe(404);
      expect(rogueItemRes.body.message).toBe('Collection not found');
    });

    it('User B cannot view items in User A collection -> returns 404', async () => {
      const colRes = await request(app)
        .post('/api/collections')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({ title: "User A Tax Files" });
      const colAId = colRes.body.data.collection._id;

      const listItemsRes = await request(app)
        .get(`/api/collections/${colAId}/items`)
        .set('Authorization', `Bearer ${tokenUserB}`);
      expect(listItemsRes.status).toBe(404);
    });
  });

  describe('4. Bank Controller Ownership Controls & Compound Filters', () => {
    it('User B cannot link their card to User A bank account -> returns 404', async () => {
      // User A creates bank
      const bankRes = await request(app)
        .post('/api/bank')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          title: "User A Checking Account",
          encryptedPayload: "bank-enc-payload",
          encryptionVersion: "1",
        });
      const bankAId = bankRes.body.data.bank._id;

      // User B creates a card
      const cardBRes = await request(app)
        .post('/api/cards')
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({
          title: "User B Card",
          encryptedPayload: "b-card-payload",
          encryptionVersion: "1",
        });
      const cardBId = cardBRes.body.data.card._id;

      // User B attempts to link their card to User A bank
      const linkRes = await request(app)
        .post(`/api/bank/${bankAId}/link-card`)
        .set('Authorization', `Bearer ${tokenUserB}`)
        .send({ cardId: cardBId });
      expect(linkRes.status).toBe(404);
      expect(linkRes.body.message).toBe('Bank not found');
    });
  });

  describe('5. CORS & Origin Enforcement', () => {
    it('blocks unauthorized origins', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'https://malicious-attacker-site.com');
      // Unauthorized origin throws error in cors callback
      expect(res.status).toBe(500);
      expect(res.body.message).toContain('not allowed by CORS');
    });

    it('allows trusted origins', async () => {
      const res = await request(app)
        .get('/api/health')
        .set('Origin', 'https://securesave.mraks.dev');
      expect(res.status).toBe(200);
      expect(res.headers['access-control-allow-origin']).toBe('https://securesave.mraks.dev');
    });
  });

  describe('6. Request Body Parameter Tampering Resistance', () => {
    it('Cannot overwrite record userId via body parameters (mass-assignment rejection)', async () => {
      const createRes = await request(app)
        .post('/api/cards')
        .set('Authorization', `Bearer ${tokenUserA}`)
        .send({
          userId: 'user-B-id',
          title: "Card with spoofed userId",
          encryptedPayload: "encrypted-payload",
          encryptionVersion: "1",
        });

      expect(createRes.status).toBe(200);
      expect(createRes.body.data.card.userId).toBe('user-A-id');
    });
  });

  describe('7. Missing JWT_SECRET Startup Protection', () => {
    it('throws error when JWT_SECRET is empty', () => {
      const originalSecret = process.env.JWT_SECRET;
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';
      delete process.env.JWT_SECRET;
      try {
        expect(() => getJwtSecret()).toThrow('JWT_SECRET environment variable is required');
      } finally {
        process.env.JWT_SECRET = originalSecret;
        process.env.NODE_ENV = originalEnv;
      }
    });

    it('throws fatal error in production when JWT_SECRET is insecure default', () => {
      const originalSecret = process.env.JWT_SECRET;
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'default-secret';
      try {
        expect(() => getJwtSecret()).toThrow(/FATAL: JWT_SECRET environment variable is missing or insecure/);
      } finally {
        process.env.JWT_SECRET = originalSecret;
        process.env.NODE_ENV = originalEnv;
      }
    });
  });
});
