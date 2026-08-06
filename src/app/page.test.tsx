import { render, screen } from "@testing-library/react";
import Home from "./page";

describe("Home", () => {
  it("renders the product name as the main heading", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: /credential bridge/i }),
    ).toBeInTheDocument();
  });

  it("renders the platform description from the README", () => {
    render(<Home />);
    expect(
      screen.getByText(
        /centralised academic credential verification platform for indonesia and southeast asia/i,
      ),
    ).toBeInTheDocument();
  });
});
