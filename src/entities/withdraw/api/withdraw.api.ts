import type {
  SubmitErrorKind,
  SubmitError,
  WithdrawDetails,
  WithdrawRequest,
  WithdrawResponse
} from "../model/types";

const BASE_PATH = "/v1/withdrawals";

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function createSubmitError(kind: SubmitErrorKind, message: string): SubmitError {
  return { kind, message };
}

function mapCreateWithdrawalError(response: Response): SubmitError | null {
  if (response.status === 409) {
    return createSubmitError("conflict", "A withdrawal with this idempotency key already exists.");
  }

  if (!response.ok) {
    return createSubmitError("server", "Withdrawal request failed. Please try again.");
  }

  return null;
}

export async function createWithdrawal(payload: WithdrawRequest): Promise<WithdrawResponse> {
  let response: Response;

  try {
    response = await fetch(BASE_PATH, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
  } catch {
    throw createSubmitError("network", "Network error. Check your connection and retry.");
  }

  const requestError = mapCreateWithdrawalError(response);
  if (requestError) {
    throw requestError;
  }

  const json = await parseJsonSafe<WithdrawResponse>(response);
  if (!json?.id) {
    throw createSubmitError("server", "Invalid response from server.");
  }

  return json;
}

export async function getWithdrawal(id: string): Promise<WithdrawDetails> {
  let response: Response;
  try {
    response = await fetch(`${BASE_PATH}/${id}`);
  } catch {
    throw createSubmitError("network", "Network error. Failed to load withdrawal status.");
  }

  if (!response.ok) {
    throw createSubmitError("server", "Failed to fetch withdrawal status.");
  }

  const json = await parseJsonSafe<WithdrawDetails>(response);
  if (!json?.id || !json.status) {
    throw createSubmitError("server", "Invalid withdrawal status response.");
  }

  return json;
}
