import { NextResponse } from "next/server";
import { getWithdrawalRecordById } from "@/server/withdrawals-memory";

export async function GET(
  _request: Request,
  context: { params: { id: string } }
) {
  const id = context.params.id;
  const record = getWithdrawalRecordById(id);

  if (!record) {
    return NextResponse.json({ error: "Withdrawal not found." }, { status: 404 });
  }

  return NextResponse.json(
    {
      id: record.id,
      amount: record.amount,
      destination: record.destination,
      currency: record.currency,
      status: record.status,
      created_at: record.created_at
    },
    { status: 200 }
  );
}
