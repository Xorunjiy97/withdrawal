"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useWithdrawStore } from "@/store/withdraw";

export type WithdrawFormValues = {
  amount: string;
  destination: string;
  confirm: boolean;
};

type WithdrawFieldName = keyof WithdrawFormValues;

const withdrawFormSchema = z.object({
  amount: z.string().refine((value) => Number(value) > 0, {
    message: "Amount must be greater than 0"
  }),
  destination: z.string().trim().min(1, "Destination is required"),
  confirm: z.boolean().refine((value) => value, {
    message: "Please confirm the request"
  })
});

export const useWithdrawFacade = () => {
  const status = useWithdrawStore((s) => s.status);
  const error = useWithdrawStore((s) => s.error);
  const withdrawal = useWithdrawStore((s) => s.withdrawal);
  const submit = useWithdrawStore((s) => s.submit);
  const retry = useWithdrawStore((s) => s.retry);
  const rehydrateRecentWithdrawal = useWithdrawStore((s) => s.rehydrateRecentWithdrawal);

  const {
    register,
    watch,
    setValue,
    formState: { touchedFields, dirtyFields }
  } = useForm<WithdrawFormValues>({
    mode: "onChange",
    defaultValues: {
      amount: "",
      destination: "",
      confirm: false
    }
  });
  const values = watch();
  const parsedForm = withdrawFormSchema.safeParse(values);
  const parsedFieldErrors = !parsedForm.success ? parsedForm.error.flatten().fieldErrors : undefined;

  useEffect(() => {
    void rehydrateRecentWithdrawal();
  }, [rehydrateRecentWithdrawal]);

  const amount = Number(values.amount);
  const destination = values.destination.trim();
  const isConfirmed = values.confirm === true;
  const canSubmit = amount > 0 && destination.length > 0 && isConfirmed && status !== "loading";

  const isAmountInteracted = Boolean(touchedFields.amount || dirtyFields.amount);
  const isDestinationInteracted = Boolean(touchedFields.destination || dirtyFields.destination);
  const isConfirmInteracted = Boolean(touchedFields.confirm || dirtyFields.confirm);

  const getFieldError = (field: WithdrawFieldName, isInteracted: boolean) =>
    isInteracted ? parsedFieldErrors?.[field]?.[0] : undefined;

  const fieldErrors = {
    amount: getFieldError("amount", isAmountInteracted),
    destination: getFieldError("destination", isDestinationInteracted),
    confirm: getFieldError("confirm", isConfirmInteracted)
  };
  const confirmChecked = isConfirmed;
  const amountField = register("amount");
  const destinationField = register("destination");

  const setConfirmChecked = (checked: boolean) => {
    setValue("confirm", checked, {
      shouldTouch: true,
      shouldValidate: true,
      shouldDirty: true
    });
  };

  const submitForm = async () => {
    if (!canSubmit) return;
    await submit({
      amount,
      destination
    });
  };

  return {
    status,
    error,
    withdrawal,
    canSubmit,
    fieldErrors,
    confirmChecked,
    amountField,
    destinationField,
    setConfirmChecked,
    submitForm,
    retry
  };
};
