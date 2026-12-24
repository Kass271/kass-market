# onion-architecture: examples

Good and bad pairs for [SKILL.md](SKILL.md). The code uses TypeScript with **Fastify**, **Drizzle** and **Zod**, in an example shop where every order belongs to a team. The same split applies to other stacks; only the API calls differ.

## §7 Route that queries the database → thin route

```ts
// ❌ presentation does data access and business rules
app.get('/teams/:teamId/orders', async (req) => {
  const rows = await db.select().from(orders).where(eq(orders.teamId, req.params.teamId));
  for (const payment of await stripe.paymentIntents.list()) { /* match and update rows */ }
  return rows.map((r) => ({ ...r, status: r.paidAt ? 'paid' : 'open' }));
});

// ✅ route: schema → service → return
app.get('/orders', { schema: { response: { 200: z.array(Order) } } }, async (req) => {
  const { teamId } = await getCaller(req);
  return orderService.list(teamId);
});
```

```ts
// ✅ service: use case, access, orchestration
export class OrderService {
  constructor(private deps: { orders: OrderRepository; payments: PaymentPort }) {}

  async list(teamId: string): Promise<Order[]> {
    const found = await this.deps.orders.listForTeam(teamId);
    return found.map((order) => ({ ...order, status: deriveStatus(order) })); // domain rule
  }
}
```

```ts
// ✅ repository: all queries, scoped to the owner, returns plain types, batches
export class OrderRepository {
  constructor(private db: Db) {}

  async saveMany(teamId: string, items: NewOrder[], tx: Db = this.db) {
    if (items.length === 0) return;
    await tx.insert(orders)
      .values(items.map((item) => ({ ...item, teamId })))
      .onConflictDoUpdate({
        target: [orders.teamId, orders.number],
        set: { total: sql`excluded.total` },
      });
  }
}
```

## §3 / §6 Database row in a "pure" helper

```ts
// ❌ domain helper typed with an infrastructure row
export function toOrder(row: typeof orders.$inferSelect): Order { /* … */ }

// ✅ the mapper lives in the repository file; helpers keep pure rules
// order.repository.ts
type OrderRow = typeof orders.$inferSelect;
const toOrder = (row: OrderRow): Order => ({ id: row.id, number: row.number, total: row.total });
// order.rules.ts
export const isOverdue = (order: Order, now: Date) => !order.paidAt && order.dueAt < now;
```

## §4 Vendor type leaking

```ts
// ❌ the service knows the payment vendor
import type Stripe from 'stripe';
function toPayment(intent: Stripe.PaymentIntent) { return { id: intent.id, amount: intent.amount }; }

// ✅ the adapter maps to the port's own type; the service sees only Payment
export class StripePayments implements PaymentPort {
  async find(id: string): Promise<Payment> {
    const intent = await this.client.paymentIntents.retrieve(id);
    return { id: intent.id, amount: intent.amount, settled: intent.status === 'succeeded' };
  }
}
```

## §4 Wide port with throwing stubs

```ts
// ❌ the core requires everything; the adapter stubs what it can't do
class BankTransfers implements PaymentProvider {
  refund() { throw new Error('not supported'); }
  subscribe() { throw new Error('not supported'); }
  find(id: string) { /* … */ }
}

// ✅ the core defines the narrow port it actually uses
export interface PaymentPort { find(id: string): Promise<Payment>; }
```

## §5 Transaction owned by the service

```ts
// ❌ independent writes; a crash after the first leaves an order without lines
await orders.insert(teamId, order);
await lines.insertMany(order.id, items);
await stock.reserve(teamId, items);

// ✅ one unit of work
await db.transaction(async (tx) => {
  await orders.insert(teamId, order, tx);
  await lines.insertMany(order.id, items, tx);
  await stock.reserve(teamId, items, tx);
});
```

## §5 Access check for referenced ids

```ts
// ❌ attaches any customer id, including another team's
async setCustomer(orderId: string, customerId: string) { /* update */ }

// ✅ the service verifies ownership, the repository stays simple
async setCustomer(teamId: string, orderId: string, customerId: string) {
  if (!(await this.customers.exists(teamId, customerId))) throw new NotFoundError('Customer not found');
  await this.orders.setCustomer(teamId, orderId, customerId);
}
```

## §6 Business rule in a repository

```ts
// ❌ the repository decides when to bump the version, and races (read, then write)
async update(id, patch) {
  const current = await this.get(id);
  const version = isMaterialChange(current, patch) ? current.version + 1 : current.version;
  await this.db.update(orders).set({ ...patch, version }).where(eq(orders.id, id));
}

// ✅ the service decides; the repository writes atomically
const bumpVersion = isMaterialChange(current, patch);            // service, domain rule
await this.orders.update(teamId, id, patch, { bumpVersion }, tx);
// repository
.set({ ...patch, ...(opts.bumpVersion && { version: sql`${orders.version} + 1` }) })
```

## §5 Background job that can crash the process

```ts
// ❌ rethrows, and nobody awaits the promise → unhandled rejection
queue.add(async () => { try { await work(); } catch (error) { await markFailed(error); throw error; } });

// ✅ failure is state, not an escaping exception
queue.add(async () => { try { await work(); } catch (error) { await markFailed(error); } });
```

## §7 Error leakage

```ts
// ❌ database messages reach the client
reply.status(500).send({ message: error.message });

// ✅ generic message for the client, details in the log
req.log.error({ err: error }, 'unhandled error');
reply.status(500).send({ message: 'Internal error' });
```

## §12 Import rules

dependency-cruiser, for TypeScript and JavaScript. Adapt the paths to the project.

```js
module.exports = { forbidden: [
  { name: 'routes-no-db', severity: 'error',
    from: { path: '^src/modules/[^/]+/routes\\.ts$' }, to: { path: '^src/db/' } },
  { name: 'adapters-not-modules', severity: 'error',
    from: { path: '^src/adapters/' }, to: { path: '^src/modules/' } },
  { name: 'no-cross-module-internals', severity: 'error',
    from: { path: '^src/modules/([^/]+)/' },
    to: { path: '^src/modules/[^/]+/(repository|constants|helpers)', pathNot: '^src/modules/$1/' } },
]};
```
