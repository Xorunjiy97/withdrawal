import type { WithdrawDetails } from "@/entities/withdraw/model/types";

type StoredWithdrawal = WithdrawDetails & {
  idempotency_key: string;
};

const byId = new Map<string, StoredWithdrawal>();
const byKey = new Map<string, StoredWithdrawal>();

function encodeRecordPayload(input: { amount: number; destination: string; created_at: string }) {
  return Buffer.from(JSON.stringify(input), "utf-8").toString("base64url");
}

function decodeRecordPayload(payload: string): { amount: number; destination: string; created_at: string } | null {
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf-8")) as {
      amount: number;
      destination: string;
      created_at: string;
    };

    if (
      !Number.isFinite(parsed.amount) ||
      typeof parsed.destination !== "string" ||
      typeof parsed.created_at !== "string"
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function createWithdrawalRecord(input: {
  amount: number;
  destination: string;
  idempotency_key: string;
}): { created: boolean; record: StoredWithdrawal } {
  const existing = byKey.get(input.idempotency_key);
  if (existing) {
    return { created: false, record: existing };
  }

  const created_at = new Date().toISOString();
  const payload = encodeRecordPayload({
    amount: input.amount,
    destination: input.destination,
    created_at
  });

  const record: StoredWithdrawal = {
    id: `wd_${crypto.randomUUID().slice(0, 8)}_${payload}`,
    amount: input.amount,
    destination: input.destination,
    currency: "USDT",
    status: "pending",
    created_at,
    idempotency_key: input.idempotency_key
  };

  byId.set(record.id, record);
  byKey.set(record.idempotency_key, record);

  return { created: true, record };
}

export function getWithdrawalRecordById(id: string): StoredWithdrawal | null {
  const fromMemory = byId.get(id);
  if (fromMemory) return fromMemory;

  const payload = id.split("_").slice(2).join("_");
  if (!payload) return null;

  const decoded = decodeRecordPayload(payload);
  if (!decoded) return null;

  return {
    id,
    amount: decoded.amount,
    destination: decoded.destination,
    currency: "USDT",
    status: "pending",
    created_at: decoded.created_at,
    idempotency_key: "reconstructed"
  };
}
