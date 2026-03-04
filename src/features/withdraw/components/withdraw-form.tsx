import React from "react";
import { ArrowUpRight, Loader2, ShieldCheck } from "lucide-react";
import type { UseFormRegisterReturn } from "react-hook-form";
import type { SubmitError, WithdrawDetails } from "@/entities/withdraw/model/types";
import type { WithdrawUiStatus } from "@/store/withdraw";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

type WithdrawFormProps = {
  status: WithdrawUiStatus;
  error: SubmitError | null;
  withdrawal: WithdrawDetails | null;
  canSubmit: boolean;
  confirmChecked: boolean;
  fieldErrors: {
    amount?: string;
    destination?: string;
    confirm?: string;
  };
  onConfirmChange: (checked: boolean) => void;
  amountField: UseFormRegisterReturn<"amount">;
  destinationField: UseFormRegisterReturn<"destination">;
  onSubmit: () => Promise<void>;
  onRetry: () => Promise<void>;
};

export const WithdrawForm = ({
  status,
  error,
  withdrawal,
  canSubmit,
  confirmChecked,
  fieldErrors,
  onConfirmChange,
  amountField,
  destinationField,
  onSubmit,
  onRetry
}: WithdrawFormProps) => {
  return (
    <main className="container max-w-2xl py-12 md:py-16">
      <Card className="border-border/70 shadow-xl shadow-slate-900/5 backdrop-blur">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2">
            <ArrowUpRight className="h-5 w-5 text-primary" />
            Withdraw USDT
          </CardTitle>
          <CardDescription>Enter destination details, then confirm your withdrawal request.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-start gap-2 rounded-md border border-border/70 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            Requests are sent with idempotency protection to prevent duplicate withdrawals.
          </div>

          <form onSubmit={(event) => event.preventDefault()} className="space-y-4">
            <label className="grid gap-2 text-sm font-medium">
              <span className="text-foreground/90">Amount</span>
              <Input
                aria-label="amount"
                type="number"
                min={0}
                step="0.01"
                placeholder="0.00"
                className="bg-white/70"
                {...amountField}
              />
              {fieldErrors.amount ? <span className="text-xs text-destructive">{fieldErrors.amount}</span> : null}
            </label>

            <label className="grid gap-2 text-sm font-medium">
              <span className="text-foreground/90">Destination</span>
              <Input
                aria-label="destination"
                type="text"
                placeholder="Wallet or destination id"
                className="bg-white/70"
                {...destinationField}
              />
              {fieldErrors.destination ? (
                <span className="text-xs text-destructive">{fieldErrors.destination}</span>
              ) : null}
            </label>

            <label className="flex items-center gap-2 rounded-md border border-border/70 bg-muted/30 px-3 py-2 text-sm">
              <Checkbox
                aria-label="confirm"
                checked={confirmChecked}
                onCheckedChange={(checked) => onConfirmChange(checked === true)}
              />
              I confirm this withdrawal request.
            </label>
            {fieldErrors.confirm ? <p className="text-xs text-destructive">{fieldErrors.confirm}</p> : null}

            <Button type="button" className="w-full sm:w-auto" disabled={!canSubmit} onClick={() => void onSubmit()}>
              {status === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit"
              )}
            </Button>

            {status === "error" && error ? (
              <p className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                {error.message}
              </p>
            ) : null}
          </form>

          {status === "error" && error?.kind === "network" ? (
            <Button type="button" variant="outline" onClick={() => void onRetry()}>
              Retry
            </Button>
          ) : null}

          {status === "success" && withdrawal ? (
            <div
              className="rounded-md border border-emerald-300/70 bg-emerald-50/80 p-4 text-sm text-emerald-900"
              data-testid="withdrawal-success"
            >
              <strong className="block pb-1 text-emerald-950">Withdrawal created</strong>
              <p className="max-w-full overflow-hidden whitespace-normal">
                <span className="font-medium">ID:</span>{" "}
                <span className="break-all align-middle">{withdrawal.id}</span>
              </p>
              <p className="capitalize">Status: {withdrawal.status}</p>
              <p>
                Amount: {withdrawal.amount} {withdrawal.currency}
              </p>
              <p>Destination: {withdrawal.destination}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
};
