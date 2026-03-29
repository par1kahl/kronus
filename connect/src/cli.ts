#!/usr/bin/env bun

import { Command } from "commander";
import {
  generateIdentityKeypair,
  getMachineFingerprint,
  saveIdentity,
  loadIdentity,
  deleteIdentity,
  getIdentityPath,
} from "./identity.js";
import type { Identity } from "./types.js";

const NOT_IMPLEMENTED = "Not yet implemented — coming in v5.3";
const VERSION = "5.3.0-dev";

const program = new Command();

program
  .name("kronus")
  .description("Kronus Connect — connect your Kronus instance to the marketplace")
  .version(VERSION);

// kronus connect
program
  .command("connect")
  .description("Register this instance with Kronus Hub")
  .action(async () => {
    const { createInterface } = await import("readline");

    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const question = (prompt: string): Promise<string> =>
      new Promise((resolve) => rl.question(prompt, resolve));

    try {
      const hubUrl = (await question("Hub URL (default: http://localhost:3100): ")).trim() || "http://localhost:3100";
      const email = (await question("Email: ")).trim();
      const password = (await question("Password (input will be visible): ")).trim();

      // Step 1: Authenticate with Hub
      let loginData: { access_token: string; refresh_token: string; user: { id: string } };
      try {
        const loginRes = await fetch(`${hubUrl}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        if (!loginRes.ok) {
          const errText = await loginRes.text();
          console.error(`Login failed: ${errText}`);
          rl.close();
          process.exit(1);
        }

        loginData = await loginRes.json() as { access_token: string; refresh_token: string; user: { id: string } };
      } catch (err) {
        console.error(`Login failed: ${err instanceof Error ? err.message : String(err)}`);
        rl.close();
        process.exit(1);
      }

      const { access_token, refresh_token, user } = loginData;

      // Step 2: Generate local Ed25519 keypair
      const keys = await generateIdentityKeypair();
      const machine_fingerprint = getMachineFingerprint();

      // Step 3: Register instance with Hub
      let registerData: { instance: { id: string; registered_at: string }; access_token: string };
      try {
        const registerRes = await fetch(`${hubUrl}/instances/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${access_token}`,
          },
          body: JSON.stringify({
            public_key: keys.publicKey,
            machine_fingerprint,
            kronus_version: VERSION,
            os: process.platform,
          }),
        });

        if (!registerRes.ok) {
          const errText = await registerRes.text();
          console.error(`Instance registration failed: ${errText}`);
          rl.close();
          process.exit(1);
        }

        registerData = await registerRes.json() as { instance: { id: string; created_at?: string }; access_token: string };
      } catch (err) {
        console.error(`Instance registration failed: ${err instanceof Error ? err.message : String(err)}`);
        rl.close();
        process.exit(1);
      }

      const { instance, access_token: newAccessToken } = registerData;

      // Step 4: Persist identity
      const identity: Identity = {
        instance_id: instance.id,
        hub_url: hubUrl,
        public_key: keys.publicKey,
        private_key: keys.privateKey,
        access_token: newAccessToken,
        refresh_token,
        registered_at: instance.created_at ?? new Date().toISOString(),
        user_id: user.id,
      };

      await saveIdentity(identity);
      console.log(`Connected! Instance ID: ${instance.id}`);
    } finally {
      rl.close();
    }
  });

// kronus disconnect
program
  .command("disconnect")
  .description("Remove instance registration")
  .action(async () => {
    const identity = await loadIdentity();

    if (!identity) {
      console.log("Not connected");
      process.exit(0);
    }

    try {
      const res = await fetch(`${identity.hub_url}/instances/${identity.instance_id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${identity.access_token}` },
      });

      if (!res.ok) {
        console.warn(`Warning: could not deregister instance on Hub (status ${res.status}) — continuing with local cleanup`);
      }
    } catch (err) {
      console.warn(`Warning: could not reach Hub — continuing with local cleanup (${err instanceof Error ? err.message : String(err)})`);
    }

    await deleteIdentity();
    console.log("Disconnected from Kronus Hub");
  });

// kronus status
program
  .command("status")
  .description("Show connection status")
  .action(async () => {
    const identity = await loadIdentity();

    if (!identity) {
      console.log("Not connected to Kronus Hub");
      process.exit(0);
    }

    console.log(`Instance ID:     ${identity.instance_id}`);
    console.log(`Hub URL:         ${identity.hub_url}`);
    console.log(`User ID:         ${identity.user_id}`);
    console.log(`Connected since: ${identity.registered_at}`);
    console.log(`Identity file:   ${getIdentityPath()}`);
  });

// kronus apps (base — list available marketplace apps)
const appsCommand = program
  .command("apps")
  .description("List available marketplace apps")
  .action(() => {
    console.log(NOT_IMPLEMENTED);
  });

// kronus apps search <query>
appsCommand
  .command("search <query>")
  .description("Search marketplace")
  .action((_query: string) => {
    console.log(NOT_IMPLEMENTED);
  });

// kronus apps update
appsCommand
  .command("update")
  .description("Update all installed apps")
  .action(() => {
    console.log(NOT_IMPLEMENTED);
  });

// kronus install <app>
program
  .command("install <app>")
  .description("Install an app")
  .action((_app: string) => {
    console.log(NOT_IMPLEMENTED);
  });

// kronus uninstall <app>
program
  .command("uninstall <app>")
  .description("Remove an app")
  .action((_app: string) => {
    console.log(NOT_IMPLEMENTED);
  });

// kronus usage
program
  .command("usage")
  .description("Show usage stats")
  .action(() => {
    console.log(NOT_IMPLEMENTED);
  });

// kronus publish <dir>
program
  .command("publish <dir>")
  .description("Submit app to marketplace (developer)")
  .action((_dir: string) => {
    console.log(NOT_IMPLEMENTED);
  });

program.parse();
