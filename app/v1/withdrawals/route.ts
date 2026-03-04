import { NextResponse } from "next/server";
import { createWithdrawalRecord } from "@/server/withdrawals-memory";

type CreateBody = {
  amount?: number;
  destination?: string;
  idempotency_key?: string;
};

export async function POST(request: Request) {
  let body: CreateBody;
  try {
    body = (await request.json()) as CreateBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const amount = Number(body.amount);
  const destination = body.destination?.trim() ?? "";
  const idempotency_key = body.idempotency_key?.trim() ?? "";

  if (!Number.isFinite(amount) || amount <= 0 || !destination || !idempotency_key) {
    return NextResponse.json({ error: "Invalid withdrawal payload." }, { status: 400 });
  }

  const result = createWithdrawalRecord({
    amount,
    destination,
    idempotency_key
  });

  if (!result.created) {
    return NextResponse.json(
      {
        error: "A withdrawal with this idempotency key already exists.",
        id: result.record.id
      },
      { status: 409 }
    );
  }

  return NextResponse.json({ id: result.record.id }, { status: 200 });
}
