# frontend-architecture: examples

Good/bad pairs for each section of [SKILL.md](SKILL.md).

## §1 Import direction

```ts
// ❌ shared component reaching into a route's private folder
// src/components/price-badge/PriceBadge.tsx
import { formatPrice } from "@/app/orders/helpers";

// ❌ one route importing another route's _components
// app/customers/page.tsx
import { OrderRow } from "@/app/orders/_components/OrderRow";

// ✅ promote what is shared, import downward only
// src/lib/format-price.ts      ← used by PriceBadge and the orders route
// src/components/price-badge/PriceBadge.tsx
import { formatPrice } from "@/lib/format-price";
```

## §2 Where a new component goes

```
# ❌ "might be reused someday" → global bucket with one consumer
src/components/OrderComparisonTable.tsx
src/components/OrderComparisonHeader.tsx

# ✅ colocated with the only route that uses it
app/orders/[orderId]/compare/
├── page.tsx
├── constants.ts
├── helpers.ts                  # diffOrders(a, b) — pure
├── helpers.test.ts
└── _components/
    ├── OrderComparisonTable/{OrderComparisonTable.tsx, OrderComparisonTable.test.tsx, index.ts}
    └── OrderComparisonHeader/{OrderComparisonHeader.tsx, OrderComparisonHeader.test.tsx, index.ts}
```

## §2 Thin page

```tsx
// ❌ page does fetching, filtering, sorting and renders 300 lines of rows
export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { fetch("/api/orders").then(r => r.json()).then(setOrders); }, []);
  const visible = orders.filter(o => /* 20 lines */).sort(/* 15 lines */);
  return <div>{/* 250 lines of row JSX */}</div>;
}

// ✅ page composes: URL state → data hook → state branches → children
export default function OrdersPage() {
  const status = useSearchParams().get("status") ?? "in_progress";
  const { data, isLoading, isError, refetch } = useOrders();   // @/lib/hooks
  if (isLoading) return <Skeleton rows={SKELETON_ROWS} />;
  if (isError) return <ErrorState onRetry={refetch} />;
  const visible = filterByStatus(data ?? [], status);                 // ./helpers.ts
  return (
    <>
      <FilterBar status={status} />
      {visible.map(order => <OrderRow key={order.id} order={order} />)}
    </>
  );
}
```

## §3 Splitting a 400-line component

```
# ❌ before
_components/ActivityPanel/ActivityPanel.tsx      # 400 lines: filter state, grouping, kind
                                                 # counting, toolbar, group headers, cards

# ✅ after
_components/ActivityPanel/
├── ActivityPanel.tsx          # ~60 lines: calls useActivityFilter, composes children
├── ActivityPanel.test.tsx
├── useActivityFilter.ts       # state: kind/author/day filters + derived list (headless hook)
├── helpers.ts                 # groupByDay(), countByKind() — pure
├── helpers.test.ts
├── constants.ts               # KIND_ORDER, DEFAULT_FILTER
├── index.ts                   # export { ActivityPanel } from "./ActivityPanel";
└── _components/
    ├── ActivityToolbar/       # presentational: props in, events out
    └── ActivityGroup/
```

```tsx
// ✅ headless hook = brain, components = looks
export function useActivityFilter(events: ActivityEvent[]) {
  const [kind, setKind] = useState<Kind | "all">("all");
  const visible = filterEvents(events, { kind });   // derived, not stored
  const groups = groupByDay(visible);
  return { kind, setKind, groups, counts: countByKind(events) };
}
```

## §3 index.ts

```ts
// ✅ one-line forwarder for one component
// _components/OrderRow/index.ts
export { OrderRow } from "./OrderRow";

// ❌ aggregate barrel over unrelated modules (cycles, hidden deps)
// _components/index.ts
export * from "./OrderRow";
export * from "./FilterBar";
export * from "./PriceBreakdownModal";
export * from "../helpers";
```

## §4 Constants and i18n

```tsx
// ❌ magic values + inline copy
<div style={{ gridTemplateColumns: "1fr 132px 92px 60px" }}>
{lines < 100 ? "Small" : "Large"}
<span>In progress</span>

// ✅ named constants hold meaning and i18n keys; text lives in the message files
export const GRID = "1fr 132px 92px 60px";
export const SIZE_SMALL_MAX = 100;
export const STATUS_META = { in_progress: { c: "var(--warn)", labelKey: "in_progress" } };
// …
<span>{t(`list.status.${STATUS_META[status].labelKey}`)}</span>
```

## §5 helper vs util vs hook

```ts
// helpers.ts (route) — pure, knows the domain
export function sizeOf(order: Order): SizeInfo { /* number of lines → S/M/L */ }

// src/lib/tracking-urls.ts — topic util, used across routes
export function trackingUrl(code: string) { return `https://tracking.example/${code}`; }

// ❌ not a hook — calls no hooks
export function useFormatPrice(usd: number) { return `$${usd.toFixed(3)}`; }
// ✅
export function formatPrice(usd: number) { return `$${usd.toFixed(3)}`; }
```

## §6 Data layer and query keys

```ts
// ❌ keys typed by hand in several places
useQuery({ queryKey: ["order-lines", orderId], queryFn: … });
qc.invalidateQueries({ queryKey: ["order-line", orderId] });        // typo → stale UI

// ✅ keys + fns colocated with hooks; export hooks only
const orderKeys = {
  all: ["orders"] as const,
  lines: (orderId: string) => [...orderKeys.all, orderId, "lines"] as const,
  history: (orderId: string) => [...orderKeys.all, orderId, "history"] as const,
};
export function useOrderLines(orderId: string) {
  return useQuery({ queryKey: orderKeys.lines(orderId), queryFn: () => api.get<OrderLine[]>(`/orders/${orderId}/lines`) });
}
export function useAddLine(orderId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AddLineInput) => api.post(`/orders/${orderId}/lines`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: orderKeys.lines(orderId) }),
  });
}
```

```tsx
// ❌ server data copied into local state
const { data } = useCustomers();
const [customers, setCustomers] = useState(data ?? []);
useEffect(() => setCustomers(data ?? []), [data]);
// ✅ read it directly; local state only for UI (selection, open/closed)
const { data: customers = [] } = useCustomers();
const [selectedId, setSelectedId] = useState<string | null>(null);
```

## §7 Server/Client boundary (apps using RSC + DAL)

```
app/settings/profile/
├── page.tsx                     # Server Component: const user = await getProfile();
├── actions.ts                   # "use server" — thin: parse(input) → updateProfile() → revalidatePath()
└── _components/ProfileForm/     # "use client" — the only interactive leaf
src/server/dal/profile.ts        # import "server-only"; auth check; returns ProfileDTO
```

```tsx
// ❌ whole page client-side just because one button is interactive
"use client";
export default function Page() { /* static content + one <button onClick> */ }

// ✅ server page, client leaf; server content passed as children
export default async function Page() {
  const profile = await getProfile();                       // DAL
  return (
    <Card>
      <ProfileSummary profile={profile} />                   {/* server */}
      <ProfileForm defaults={profile}>                       {/* "use client" */}
        <HelpText />                                         {/* server, via children */}
      </ProfileForm>
    </Card>
  );
}
```

```ts
// ✅ Server Action = public endpoint: validate + authorize every time
"use server";
export async function updateProfileAction(raw: unknown) {
  const input = ProfileInput.parse(raw);
  await updateProfile(input);              // DAL re-checks the session
  revalidatePath("/settings/profile");
}
```

In a client-fetched app (TanStack Query against a separate API) a settings page follows the §2 "thin page" example instead: a client page calls the data hooks, mutations go through hooks, and there is no DAL in Next.js.

## §9 Lint boundaries (recommendation)

```js
// eslint.config.js
"import/no-restricted-paths": ["error", { zones: [
  { target: "./src/components", from: "./src/app" },   // shared must not import routes
  { target: "./src/lib",        from: "./src/app" },
  { target: "./src/lib",        from: "./src/components" },
]}]
```
