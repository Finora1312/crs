import type { OrderStatus } from "@/domain/order-status";

const labels: Record<OrderStatus, string> = {
  SUBMITTED: "Submitted", VALIDATED: "Validated", QUOTED: "Quoted",
  AWAITING_PAYMENT: "Awaiting payment", PAID: "Paid · simulated", QUEUED: "Queued",
  SCANNING: "Scanning", ANALYZING: "Analyzing", REPORT_READY: "Report ready",
  DELIVERED: "Delivered", CANCELLED: "Cancelled", FAILED: "Failed", REFUNDED: "Refunded"
};
const tones: Record<OrderStatus, string> = {
  SUBMITTED: "neutral", VALIDATED: "info", QUOTED: "info", AWAITING_PAYMENT: "warning",
  PAID: "success", QUEUED: "info", SCANNING: "scanning", ANALYZING: "scanning",
  REPORT_READY: "success", DELIVERED: "success", CANCELLED: "neutral", FAILED: "danger",
  REFUNDED: "purple"
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`status-badge status-${tones[status]}`}>{labels[status]}</span>;
}
