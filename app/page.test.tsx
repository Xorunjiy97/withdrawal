import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import WithdrawPage from "./page";
import { useWithdrawStore } from "@/store/withdraw";

function resetStore() {
  useWithdrawStore.setState({
    status: "idle",
    error: null,
    withdrawal: null,
    lastSubmission: null
  });
}

describe("Withdraw page", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
    resetStore();
  });

  it("submits successfully and renders withdrawal status", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "wd_1" }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "wd_1",
            amount: 25,
            destination: "0xabc",
            currency: "USDT",
            status: "pending",
            created_at: new Date().toISOString()
          }),
          { status: 200 }
        )
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<WithdrawPage />);

    fireEvent.change(screen.getByLabelText("amount"), { target: { value: "25" } });
    fireEvent.change(screen.getByLabelText("destination"), { target: { value: "0xabc" } });
    fireEvent.click(screen.getByLabelText("confirm"));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(screen.getByTestId("withdrawal-success")).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/v1/withdrawals",
      expect.objectContaining({
        method: "POST"
      })
    );

    const firstBody = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string) as {
      idempotency_key: string;
    };
    expect(firstBody.idempotency_key).toBeTruthy();
    expect(screen.getByText("Status: pending")).toBeInTheDocument();
  });

  it("renders user-friendly conflict message on 409", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify({ code: "duplicate" }), { status: 409 })
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<WithdrawPage />);

    fireEvent.change(screen.getByLabelText("amount"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText("destination"), { target: { value: "wallet-1" } });
    fireEvent.click(screen.getByLabelText("confirm"));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() =>
      expect(
        screen.getByText("A withdrawal with this idempotency key already exists.")
      ).toBeInTheDocument()
    );
  });

  it("prevents duplicate submit while request is in progress", async () => {
    let resolveFirstRequest: ((value: Response) => void) | undefined;
    const firstRequest = new Promise<Response>((resolve) => {
      resolveFirstRequest = resolve;
    });

    const fetchMock = vi.fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "wd_2",
            amount: 99,
            destination: "0xdef",
            currency: "USDT",
            status: "pending",
            created_at: new Date().toISOString()
          }),
          { status: 200 }
        )
      );

    vi.stubGlobal("fetch", fetchMock);
    render(<WithdrawPage />);

    fireEvent.change(screen.getByLabelText("amount"), { target: { value: "99" } });
    fireEvent.change(screen.getByLabelText("destination"), { target: { value: "0xdef" } });
    fireEvent.click(screen.getByLabelText("confirm"));

    const submitButton = screen.getByRole("button", { name: "Submit" });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    expect(fetchMock).toHaveBeenCalledTimes(1);

    expect(resolveFirstRequest).toBeDefined();
    resolveFirstRequest!(new Response(JSON.stringify({ id: "wd_2" }), { status: 200 }));

    await waitFor(() => {
      expect(screen.getByTestId("withdrawal-success")).toBeInTheDocument();
    });
  });
});
