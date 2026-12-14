import { promises as fs } from "fs";
import path from "path";
import type { Order, StoreData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "orders.json");

async function ensureStore(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    const empty: StoreData = { orders: [] };
    await fs.writeFile(STORE_PATH, JSON.stringify(empty, null, 2), "utf8");
  }
}

export async function readStore(): Promise<StoreData> {
  await ensureStore();
  const raw = await fs.readFile(STORE_PATH, "utf8");
  try {
    const parsed = JSON.parse(raw) as StoreData;
    const orders = Array.isArray(parsed.orders)
      ? parsed.orders.map((order) => ({
          ...order,
          source: order.source || "online",
        }))
      : [];
    return { orders };
  } catch {
    return { orders: [] };
  }
}

export async function writeStore(data: StoreData): Promise<void> {
  await ensureStore();
  await fs.writeFile(STORE_PATH, JSON.stringify(data, null, 2), "utf8");
}

export async function listOrders(): Promise<Order[]> {
  const store = await readStore();
  return [...store.orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getOrderByCode(code: string): Promise<Order | undefined> {
  const store = await readStore();
  const normalized = code.trim().toUpperCase();
  return store.orders.find(
    (o) =>
      o.code.toUpperCase() === normalized ||
      o.ticketCode.toUpperCase() === normalized
  );
}

export async function getOrderById(id: string): Promise<Order | undefined> {
  const store = await readStore();
  return store.orders.find((o) => o.id === id);
}

export async function saveOrder(order: Order): Promise<Order> {
  const store = await readStore();
  const index = store.orders.findIndex((o) => o.id === order.id);
  if (index >= 0) {
    store.orders[index] = order;
  } else {
    store.orders.push(order);
  }
  await writeStore(store);
  return order;
}

export async function updateOrder(
  id: string,
  patch: Partial<Order>
): Promise<Order | null> {
  const store = await readStore();
  const index = store.orders.findIndex((o) => o.id === id);
  if (index < 0) return null;
  const next: Order = {
    ...store.orders[index],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  store.orders[index] = next;
  await writeStore(store);
  return next;
}

export async function deleteOrder(id: string): Promise<boolean> {
  const store = await readStore();
  const next = store.orders.filter((o) => o.id !== id);
  if (next.length === store.orders.length) return false;
  await writeStore({ orders: next });
  return true;
}
