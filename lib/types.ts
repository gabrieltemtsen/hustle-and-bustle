import type { TicketCategory } from "./event";

export type OrderStatus = "pending" | "confirmed" | "rejected" | "checked_in";
export type OrderSource = "online" | "walkup" | "comp";

export type Order = {
  id: string;
  code: string;
  tierId: TicketCategory;
  quantity: number;
  unitPrice: number;
  total: number;
  guestName: string;
  email: string;
  phone: string;
  transferRef: string;
  notes?: string;
  status: OrderStatus;
  source: OrderSource;
  ticketCode: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  checkedInAt?: string;
  checkedInBy?: string;
};

export type StoreData = {
  orders: Order[];
};
