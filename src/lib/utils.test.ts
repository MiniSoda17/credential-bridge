import { cn } from "./utils";

describe("cn", () => {
  it("joins multiple class name strings with a space", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("filters out falsy values", () => {
    expect(cn("a", false && "b", undefined, null, "", "c")).toBe("a c");
  });

  it("returns an empty string when given no truthy values", () => {
    expect(cn(undefined, null, false)).toBe("");
  });
});
