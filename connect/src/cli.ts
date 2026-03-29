#!/usr/bin/env bun

import { Command } from "commander";

const NOT_IMPLEMENTED = "Not yet implemented — coming in v5.3";

const program = new Command();

program
  .name("kronus")
  .description("Kronus Connect — connect your Kronus instance to the marketplace")
  .version("5.3.0-dev");

// kronus connect
program
  .command("connect")
  .description("Register this instance with Kronus Hub")
  .action(() => {
    console.log(NOT_IMPLEMENTED);
  });

// kronus disconnect
program
  .command("disconnect")
  .description("Remove instance registration")
  .action(() => {
    console.log(NOT_IMPLEMENTED);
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

// kronus status
program
  .command("status")
  .description("Show connection status")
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
