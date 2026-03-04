"use client";

import React from "react";
import { WithdrawForm } from "./components/withdraw-form";
import { useWithdrawFacade } from "./withdraw.facade";

export const WithdrawPage = () => {
  const facade = useWithdrawFacade();

  return (
    <WithdrawForm
      status={facade.status}
      error={facade.error}
      withdrawal={facade.withdrawal}
      canSubmit={facade.canSubmit}
      confirmChecked={facade.confirmChecked}
      fieldErrors={facade.fieldErrors}
      onConfirmChange={facade.setConfirmChecked}
      amountField={facade.amountField}
      destinationField={facade.destinationField}
      onSubmit={facade.submitForm}
      onRetry={facade.retry}
    />
  );
};
