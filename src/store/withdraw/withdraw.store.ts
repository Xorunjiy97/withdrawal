"use client";

import { create } from "zustand";
import { createIdempotencyKey } from "@/shared/lib/idempotency";
import { createWithdrawal, getWithdrawal } from "@/entities/withdraw/api/withdraw.api";
import type { SubmitError, WithdrawDetails } from "@/entities/withdraw/model/types";

export type WithdrawUiStatus = "idle" | "loading" | "success" | "error";

type WithdrawStore = {
  status: WithdrawUiStatus;
  error: SubmitError | null;
  withdrawal: WithdrawDetails | null;
  idempotencyKey: string;
  lastSubmission: { amount: number; destination: string } | null;
  submit: (payload: { amount: number; destination: string }) => Promise<void>;
  retry: () => Promise<void>;
  rehydrateRecentWithdrawal: () => Promise<void>;
};

const LAST_WITHDRAWAL_KEY = "last-withdrawal";
const MAX_AGE_MS = 5 * 60 * 1000;

function readStoredWithdrawalId() {
  if (typeof window === "undefined") return null;

  const raw = window.sessionStorage.getItem(LAST_WITHDRAWAL_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { id: string; createdAt: number };
    if (Date.now() - parsed.createdAt > MAX_AGE_MS) {
      window.sessionStorage.removeItem(LAST_WITHDRAWAL_KEY);
      return null;
    }

    return parsed.id;
  } catch {
    return null;
  }
}

function storeWithdrawalId(id: string) {
  if (typeof window === "undefined") return;

  window.sessionStorage.setItem(
    LAST_WITHDRAWAL_KEY,
    JSON.stringify({
      id,
      createdAt: Date.now()
    })
  );
}

export const useWithdrawStore = create<WithdrawStore>((set, get) => ({
  status: "idle",
  error: null,
  withdrawal: null,
  idempotencyKey: createIdempotencyKey(),
  lastSubmission: null,
  submit: async (payload) => {
    const { status, idempotencyKey } = get();
    if (status === "loading") return;

    const normalizedDestination = payload.destination.trim();
    if (!Number.isFinite(payload.amount) || payload.amount <= 0 || !normalizedDestination) return;

    set({
      status: "loading",
      error: null,
      lastSubmission: {
        amount: payload.amount,
        destination: normalizedDestination
      }
    });

    try {
      const createResult = await createWithdrawal({
        amount: payload.amount,
        destination: normalizedDestination,
        idempotency_key: idempotencyKey
      });

      const withdrawal = await getWithdrawal(createResult.id);
      storeWithdrawalId(withdrawal.id);

      set({
        status: "success",
        error: null,
        withdrawal,
        idempotencyKey: createIdempotencyKey()
      });
    } catch (error) {
      set({ status: "error", error: error as SubmitError });
    }
  },
  retry: async () => {
    const { status, lastSubmission, submit } = get();
    if (status === "loading" || !lastSubmission) return;
    await submit(lastSubmission);
  },
  rehydrateRecentWithdrawal: async () => {
    if (get().status === "loading") return;

    const id = readStoredWithdrawalId();
    if (!id) return;

    set({ status: "loading", error: null });
    try {
      const withdrawal = await getWithdrawal(id);
      set({ status: "success", withdrawal });
    } catch (error) {
      set({ status: "error", error: error as SubmitError });
    }
  }
}));
