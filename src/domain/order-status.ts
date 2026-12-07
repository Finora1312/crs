export const ORDER_STATUSES = [
  "SUBMITTED", "VALIDATED", "QUOTED", "AWAITING_PAYMENT", "PAID",
  "QUEUED", "SCANNING", "ANALYZING", "REPORT_READY", "DELIVERED",
  "CANCELLED", "FAILED", "REFUNDED"
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  SUBMITTED: ["VALIDATED", "CANCELLED", "FAILED"],
  VALIDATED: ["QUOTED", "CANCELLED", "FAILED"],
  QUOTED: ["AWAITING_PAYMENT", "CANCELLED"],
  AWAITING_PAYMENT: ["PAID", "CANCELLED", "FAILED"],
  PAID: ["QUEUED", "REFUNDED"],
  QUEUED: ["SCANNING", "CANCELLED", "FAILED"],
  SCANNING: ["ANALYZING", "FAILED", "CANCELLED"],
  ANALYZING: ["REPORT_READY", "FAILED"],
  REPORT_READY: ["DELIVERED", "FAILED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  FAILED: ["REFUNDED"],
  REFUNDED: []
};

export function allowedNextStatuses(status: OrderStatus): readonly OrderStatus[] {
  return ALLOWED_TRANSITIONS[status];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function isTerminalStatus(status: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}
