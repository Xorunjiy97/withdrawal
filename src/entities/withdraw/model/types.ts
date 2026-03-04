export type WithdrawStatus = "pending" | "processing" | "completed" | "failed";

export type WithdrawRequest = {
  amount: number;
  destination: string;
  idempotency_key: string;
};

export type WithdrawResponse = {
  id: string;
};

export type WithdrawDetails = {
  id: string;
  amount: number;
  destination: string;
  currency: "USDT";
  status: WithdrawStatus;
  created_at: string;
};

export type SubmitErrorKind = "conflict" | "network" | "server";

export type SubmitError = {
  kind: SubmitErrorKind;
  message: string;
};
