import { describe, expect, it } from "vitest";
import { isLocalDevOrigin, isLocalDevRequestUrl } from "./localDev";

describe("isLocalDevOrigin", () => {
  it("detects localhost and LAN", () => {
    expect(isLocalDevOrigin("http://localhost:3000")).toBe(true);
    expect(isLocalDevOrigin("http://127.0.0.1:3000")).toBe(true);
    expect(isLocalDevOrigin("http://192.168.0.10:3000")).toBe(true);
    expect(isLocalDevOrigin("http://10.0.0.5:3000")).toBe(true);
    expect(isLocalDevOrigin("https://moji.app")).toBe(false);
  });

  it("parses request urls", () => {
    expect(isLocalDevRequestUrl("http://192.168.1.20:3000/login")).toBe(true);
    expect(isLocalDevRequestUrl("https://moji.app/login")).toBe(false);
  });
});
