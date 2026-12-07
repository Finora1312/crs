import { z } from "zod";

export const createOrderSchema = z.object({
  subjectName: z.string().trim().min(2).max(80),
  contactEmail: z.string().trim().email().max(254),
  walletType: z.enum(["BTC", "ETH", "SOL", "MULTI"]),
  lastKnownAddress: z.string().trim().max(200).optional().or(z.literal("")),
  incidentType: z.enum([
    "LOST_SEED_PHRASE",
    "LOST_PRIVATE_KEY",
    "FORGOTTEN_PASSWORD",
    "WRONG_ADDRESS",
    "EXCHANGE_FAILURE",
    "OTHER"
  ]),
  incidentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  tier: z.enum(["BASIC", "STANDARD", "DEEP"]),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
  consent: z.literal(true)
}).strict();

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
