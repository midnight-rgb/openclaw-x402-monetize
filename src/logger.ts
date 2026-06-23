import { appendFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { TransactionLogEntry } from "./types.js";

export class TransactionLogger {
  private readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = resolve(filePath);
  }

  async log(entry: Omit<TransactionLogEntry, "ts">): Promise<void> {
    const payload: TransactionLogEntry = {
      ts: new Date().toISOString(),
      ...entry
    };

    await mkdir(dirname(this.filePath), { recursive: true });
    await appendFile(this.filePath, `${JSON.stringify(payload)}\n`, "utf8");
  }
}

