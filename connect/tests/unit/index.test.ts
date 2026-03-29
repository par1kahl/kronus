// tests/unit/index.test.ts
// Unit tests for the Connect SDK public surface (connect/src/index.ts).
// These run in-process — no subprocess needed — so they are fast.
//
// Run from the connect/ directory: bun test tests/unit/index.test.ts

import { describe, it, expect } from "bun:test";
import {
  VERSION,
  connectToHub,
  disconnectFromHub,
  getStatus,
} from "../../src/index";

// ------------------------------------------------------------------
// VERSION constant
// ------------------------------------------------------------------

describe("VERSION", () => {
  it('should equal "5.3.0-dev"', () => {
    // Arrange & Act — VERSION is a module-level constant, no invocation needed

    // Assert
    expect(VERSION).toBe("5.3.0-dev");
  });
});

// ------------------------------------------------------------------
// connectToHub()
// ------------------------------------------------------------------

describe("connectToHub()", () => {
  it('should reject with an error containing "Not yet implemented"', async () => {
    // Arrange
    let caughtError: unknown;

    // Act
    try {
      await connectToHub();
    } catch (error) {
      caughtError = error;
    }

    // Assert
    expect(caughtError).toBeInstanceOf(Error);
    expect((caughtError as Error).message).toContain("Not yet implemented");
  });

  it("should reject (never resolve)", async () => {
    // Arrange
    let resolved = false;

    // Act
    try {
      await connectToHub();
      resolved = true; // should never reach here
    } catch {
      // expected
    }

    // Assert
    expect(resolved).toBe(false);
  });
});

// ------------------------------------------------------------------
// disconnectFromHub()
// ------------------------------------------------------------------

describe("disconnectFromHub()", () => {
  it('should reject with an error containing "Not yet implemented"', async () => {
    // Arrange
    let caughtError: unknown;

    // Act
    try {
      await disconnectFromHub();
    } catch (error) {
      caughtError = error;
    }

    // Assert
    expect(caughtError).toBeInstanceOf(Error);
    expect((caughtError as Error).message).toContain("Not yet implemented");
  });

  it("should reject (never resolve)", async () => {
    // Arrange
    let resolved = false;

    // Act
    try {
      await disconnectFromHub();
      resolved = true; // should never reach here
    } catch {
      // expected
    }

    // Assert
    expect(resolved).toBe(false);
  });
});

// ------------------------------------------------------------------
// getStatus()
// ------------------------------------------------------------------

describe("getStatus()", () => {
  it("should resolve (not throw)", async () => {
    // Act & Assert — expect.assertions(0) pattern: just confirm it resolves
    await expect(getStatus()).resolves.toBeDefined();
  });

  it("should return an object with connected: false", async () => {
    // Act
    const status = await getStatus();

    // Assert
    expect(status.connected).toBe(false);
  });

  it("should return the current VERSION in the status object", async () => {
    // Act
    const status = await getStatus();

    // Assert
    expect(status.version).toBe(VERSION);
  });

  it("should include a message field in the returned object", async () => {
    // Act
    const status = await getStatus();

    // Assert
    expect(typeof status.message).toBe("string");
  });

  it("should return a plain object (not null, not an array)", async () => {
    // Act
    const status = await getStatus();

    // Assert
    expect(status).not.toBeNull();
    expect(Array.isArray(status)).toBe(false);
    expect(typeof status).toBe("object");
  });
});
