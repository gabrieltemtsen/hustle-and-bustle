import { customAlphabet } from "nanoid";

const orderAlphabet = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 6);
const ticketAlphabet = customAlphabet("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);

export function createOrderCode(): string {
  return `HB-${orderAlphabet()}`;
}

export function createTicketCode(): string {
  return `TKT-${ticketAlphabet()}`;
}

export function createOrderId(): string {
  return `ord_${Date.now().toString(36)}_${orderAlphabet().toLowerCase()}`;
}
