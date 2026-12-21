import { describe, expect, it } from "vitest";
import { checkBasicAuth } from "./auth";

const basic = (u: string, p: string) => "Basic " + btoa(`${u}:${p}`);

describe("team password", () => {
  it("is open in development when no password is set, closed in production", () => {
    expect(checkBasicAuth(null, undefined, "development")).toBe("ok");
    expect(checkBasicAuth(null, undefined, "production")).toBe("unconfigured");
    expect(checkBasicAuth(basic("a", ""), "", "production")).toBe("unconfigured");
  });

  it("checks the password and ignores the user name", () => {
    expect(checkBasicAuth(null, "s3cret", "production")).toBe("missing");
    expect(checkBasicAuth(basic("any", "s3cret"), "s3cret", "production")).toBe("ok");
    expect(checkBasicAuth(basic("any", "s3cre"), "s3cret", "production")).toBe("wrong");
    expect(checkBasicAuth(basic("any", "pa:ss"), "pa:ss", "production")).toBe("ok");
    expect(checkBasicAuth("Basic !!!", "s3cret", "production")).toBe("wrong");
  });
});
