import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SessionUnavailable } from "../session-unavailable";

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

it("shows a recoverable permissions error and retries the current page", () => {
  render(<SessionUnavailable />);
  expect(screen.getByRole("alert")).toHaveTextContent("account permissions");
  fireEvent.click(screen.getByRole("button", { name: "Retry" }));
  expect(refresh).toHaveBeenCalledOnce();
});
