import { describe, expect, it } from "vitest";
import { buildCsp, newNonce } from "@/lib/csp";
import { cleanEnv } from "@/lib/supabase/env";

describe("buildCsp", () => {
  const prod = buildCsp("abc123", { dev: false, supabaseUrl: "https://x.supabase.co" });

  it("only runs scripts with the request's nonce, never eval in production", () => {
    expect(prod).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(prod).not.toContain("unsafe-eval");
    expect(prod).not.toMatch(/script-src[^;]*unsafe-inline/);
  });

  it("blocks framing, plugins, base-tag hijacks and off-site form posts", () => {
    for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "upgrade-insecure-requests"]) {
      expect(prod).toContain(d);
    }
  });

  it("lets the page talk only to itself and Supabase", () => {
    expect(prod).toContain("connect-src 'self' https://x.supabase.co");
  });

  it("allows Cloudflare's CAPTCHA frame and script, and no other outside frame", () => {
    expect(prod).toContain("frame-src https://challenges.cloudflare.com");
    expect(prod).toMatch(/script-src [^;]*https:\/\/challenges\.cloudflare\.com/);
    expect(prod).not.toMatch(/frame-src[^;]*\*/);
  });

  it("allows eval and the reload socket in development only", () => {
    const dev = buildCsp("n", { dev: true, supabaseUrl: "http://127.0.0.1:54321" });
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).toContain("ws:");
    expect(dev).not.toContain("upgrade-insecure-requests");
  });
});

describe("newNonce", () => {
  it("is fresh every time and 128 bits long", () => {
    const a = newNonce();
    expect(a).not.toBe(newNonce());
    expect(atob(a)).toHaveLength(16);
  });
});

describe("cleanEnv", () => {
  it("strips invisible characters a copy-paste can add", () => {
    expect(cleanEnv(" key ")).toBe("key");
    expect(cleanEnv("﻿key​\n")).toBe("key");
    expect(cleanEnv(undefined)).toBe("");
  });
});
