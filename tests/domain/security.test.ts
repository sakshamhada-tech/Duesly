import { describe, expect, it } from "vitest";
import { buildCsp, newNonce } from "@/lib/csp";
import { SECURITY_HEADERS } from "@/lib/securityHeaders";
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

  it("blocks everything by default and allows only what the app needs", () => {
    expect(prod.startsWith("default-src 'none'; ")).toBe(true);
    for (const d of [
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "worker-src 'self'",
      "manifest-src 'self'",
      "frame-src https://challenges.cloudflare.com",
    ]) {
      expect(prod).toContain(d);
    }
    expect(prod).not.toMatch(/unsafe-inline|unsafe-eval/);
  });

  it("allows styles only from our own files or with the request's nonce in production", () => {
    const style = prod.match(/style-src ([^;]*)/)![1];
    expect(style).toBe("'self' 'nonce-abc123'");
    expect(style).not.toMatch(/unsafe-inline|data:|https:|\*/);
  });

  it("allows eval and the reload socket in development only", () => {
    const dev = buildCsp("n", { dev: true, supabaseUrl: "http://127.0.0.1:54321" });
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).toContain("ws:");
    expect(dev).not.toContain("upgrade-insecure-requests");
    expect(dev).toMatch(/style-src[^;]*'unsafe-inline'/); // the dev server injects styles while editing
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

describe("SECURITY_HEADERS", () => {
  const get = (k: string) => SECURITY_HEADERS.find((h) => h.key === k)?.value;
  it("keeps our files from being loaded by other sites", () => {
    expect(get("Cross-Origin-Resource-Policy")).toBe("same-origin");
  });
  it("isolates the page from cross-origin resources that did not opt in", () => {
    expect(get("Cross-Origin-Embedder-Policy")).toBe("credentialless");
    expect(get("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });
  it("keeps HSTS, framing and sniffing protections", () => {
    expect(get("Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains; preload");
    expect(get("X-Frame-Options")).toBe("DENY");
    expect(get("X-Content-Type-Options")).toBe("nosniff");
  });
});

describe("service worker CSP", () => {
  it("blocks everything except its own script and same-site fetches", async () => {
    const { SW_CSP } = await import("@/lib/securityHeaders");
    expect(SW_CSP).toBe("default-src 'none'; script-src 'self'; connect-src 'self'");
  });
});
