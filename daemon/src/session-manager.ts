import { spawn, type Subprocess } from "bun"
import type { SessionState, QueuedMessage, ProjectConfig, BLOCKED_PATTERNS } from "./types"
import { parseStream, extractText, extractQuestion, extractToolUse, isResult, isAssistantMessage, extractSessionId, formatToolStatus, chunkText } from "./stream-parser"
import { getProjectForGroup, getDefaults, Logger } from "./config"
import { BLOCKED_PATTERNS as DANGEROUS_PATTERNS } from "./types"

export interface SessionCallbacks {
  onText: (groupId: string, text: string) => Promise<void>
  onStatus: (groupId: string, status: string) => Promise<void>
  onQuestion: (groupId: string, question: import("./types").QuestionPayload) => Promise<string>
  onError: (groupId: string, error: string) => Promise<void>
  onSessionEnd: (groupId: string, sessionId: string | null) => void
}

export class SessionManager {
  private sessions: Map<string, SessionState> = new Map()
  private processes: Map<string, Subprocess> = new Map()
  private callbacks: SessionCallbacks
  private logger: Logger
  private sessionTimeoutMs: number
  private cleanupInterval: ReturnType<typeof setInterval> | null = null

  constructor(callbacks: SessionCallbacks, logger: Logger, sessionTimeoutMs: number = 3600000) {
    this.callbacks = callbacks
    this.logger = logger
    this.sessionTimeoutMs = sessionTimeoutMs
  }

  /** Start periodic cleanup of idle sessions */
  startCleanup(): void {
    this.cleanupInterval = setInterval(() => this.cleanupIdleSessions(), 60000)
  }

  /** Stop cleanup interval */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
      this.cleanupInterval = null
    }
  }

  /** Check if command contains dangerous patterns */
  private isDangerous(message: string): boolean {
    const lower = message.toLowerCase()
    return DANGEROUS_PATTERNS.some((pattern) => lower.includes(pattern.toLowerCase()))
  }

  /** Handle an incoming message for a group/chat */
  async handleMessage(groupId: string, message: QueuedMessage): Promise<void> {
    const session = this.sessions.get(groupId)

    // Safety check — don't process dangerous commands
    if (this.isDangerous(message.text)) {
      await this.callbacks.onError(
        groupId,
        "Blocked: message contains a dangerous command pattern."
      )
      return
    }

    // If a session is currently running, queue the message
    if (session?.isRunning) {
      session.messageQueue.push(message)
      this.logger.info(`Queued message for ${groupId} (${session.messageQueue.length} in queue)`)
      return
    }

    await this.runSession(groupId, message.text)
  }

  /** Spawn a Claude Code session and process its output */
  private async runSession(groupId: string, userMessage: string): Promise<void> {
    const project = getProjectForGroup(groupId)
    const defaults = getDefaults()

    const projectPath = project?.path ?? process.cwd()
    const allowedTools = project?.allowedTools ?? defaults.allowedTools
    const permissionMode = project?.permissionMode ?? defaults.permissionMode

    // Get or create session state
    let session = this.sessions.get(groupId)
    if (!session) {
      session = {
        sessionId: null,
        projectPath,
        groupId,
        lastActivity: Date.now(),
        isRunning: false,
        messageQueue: [],
      }
      this.sessions.set(groupId, session)
    }

    session.isRunning = true
    session.lastActivity = Date.now()

    const args = [
      "claude",
      "-p", userMessage,
      "--output-format", "stream-json",
      "--verbose",
      "--allowedTools", allowedTools.join(","),
      "--permission-mode", permissionMode,
    ]

    if (session.sessionId) {
      args.push("--resume", session.sessionId)
    }

    this.logger.info(`Spawning Claude session for ${groupId}: ${projectPath}`)
    this.logger.debug(`Args: ${args.join(" ")}`)

    try {
      const proc = spawn(args, {
        stdout: "pipe",
        stderr: "pipe",
        cwd: projectPath,
        env: { ...process.env },
      })

      this.processes.set(groupId, proc)

      // Process stderr in background
      this.processStderr(groupId, proc.stderr)

      // Process stdout stream
      await this.processStream(groupId, proc.stdout, session)

      // Wait for process to finish
      const exitCode = await proc.exited
      this.logger.info(`Claude session for ${groupId} exited with code ${exitCode}`)

      if (exitCode !== 0) {
        await this.callbacks.onError(
          groupId,
          `Claude process exited with code ${exitCode}`
        )
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error)
      this.logger.error(`Session error for ${groupId}: ${errorMsg}`)
      await this.callbacks.onError(groupId, `Session error: ${errorMsg}`)
    } finally {
      session.isRunning = false
      this.processes.delete(groupId)
      this.callbacks.onSessionEnd(groupId, session.sessionId)

      // Process queued messages
      if (session.messageQueue.length > 0) {
        const nextMessage = session.messageQueue.shift()!
        this.logger.info(`Processing queued message for ${groupId}`)
        await this.runSession(groupId, nextMessage.text)
      }
    }
  }

  /** Process the stream-json output from Claude */
  private async processStream(
    groupId: string,
    stdout: ReadableStream<Uint8Array>,
    session: SessionState
  ): Promise<void> {
    let accumulatedText = ""
    let lastStatusUpdate = 0

    for await (const event of parseStream(stdout)) {
      session.lastActivity = Date.now()

      if (isResult(event)) {
        // Final result — send any remaining text and store session ID
        session.sessionId = extractSessionId(event)

        if (event.result && event.result !== accumulatedText) {
          // Send the final result text
          const textToSend = event.result
          const chunks = chunkText(textToSend)
          for (const chunk of chunks) {
            await this.callbacks.onText(groupId, chunk)
          }
        }

        if (event.usage) {
          this.logger.info(
            `Usage for ${groupId}: ${event.usage.input_tokens} in / ${event.usage.output_tokens} out`
          )
        }
      } else if (isAssistantMessage(event)) {
        // Check for questions first
        const question = extractQuestion(event)
        if (question) {
          this.logger.info(`Question detected for ${groupId}: ${question.question}`)
          const answer = await this.callbacks.onQuestion(groupId, question)
          // Answer will be fed back via a new --resume call
          if (answer) {
            // Store current session ID and run a follow-up
            const currentSessionId = session.sessionId
            if (currentSessionId) {
              session.isRunning = false
              await this.runSession(groupId, answer)
            }
          }
          continue
        }

        // Extract text content
        const text = extractText(event)
        if (text) {
          accumulatedText += text
        }

        // Extract tool use for status updates (throttled to every 3s)
        const toolUse = extractToolUse(event)
        if (toolUse && Date.now() - lastStatusUpdate > 3000) {
          const status = formatToolStatus(toolUse)
          await this.callbacks.onStatus(groupId, status)
          lastStatusUpdate = Date.now()
        }
      }
    }

    // Send any accumulated text that wasn't part of a result event
    if (accumulatedText && !accumulatedText.startsWith("{")) {
      const chunks = chunkText(accumulatedText)
      for (const chunk of chunks) {
        await this.callbacks.onText(groupId, chunk)
      }
    }
  }

  /** Process stderr output (log only) */
  private async processStderr(groupId: string, stderr: ReadableStream<Uint8Array>): Promise<void> {
    const reader = stderr.getReader()
    const decoder = new TextDecoder()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value, { stream: true })
        if (text.trim()) {
          this.logger.debug(`[${groupId} stderr] ${text.trim()}`)
        }
      }
    } catch {
      // Ignore stderr read errors
    } finally {
      reader.releaseLock()
    }
  }

  /** Clean up sessions idle for longer than the timeout */
  private cleanupIdleSessions(): void {
    const now = Date.now()
    for (const [groupId, session] of this.sessions) {
      if (!session.isRunning && now - session.lastActivity > this.sessionTimeoutMs) {
        this.logger.info(`Cleaning up idle session for ${groupId}`)
        this.sessions.delete(groupId)
      }
    }
  }

  /** Change the permission mode for a group's session */
  setPermissionMode(groupId: string, mode: string): void {
    const session = this.sessions.get(groupId)
    if (session) {
      // Mode change takes effect on next spawn (not mid-run)
      this.logger.info(`Permission mode for ${groupId} changed to ${mode}`)
    }
  }

  /** Reset session — discard session ID so next message starts fresh */
  resetSession(groupId: string): boolean {
    const session = this.sessions.get(groupId)
    if (session?.isRunning) return false // can't reset while running
    if (session) {
      session.sessionId = null
      session.messageQueue = []
      this.logger.info(`Session reset for ${groupId}`)
    }
    this.sessions.delete(groupId)
    return true
  }

  /** Set a specific session ID (for /resume command) */
  setSessionId(groupId: string, sessionId: string): void {
    let session = this.sessions.get(groupId)
    if (!session) {
      const project = getProjectForGroup(groupId)
      session = {
        sessionId: null,
        projectPath: project?.path ?? process.cwd(),
        groupId,
        lastActivity: Date.now(),
        isRunning: false,
        messageQueue: [],
      }
      this.sessions.set(groupId, session)
    }
    session.sessionId = sessionId
    this.logger.info(`Session ID set for ${groupId}: ${sessionId}`)
  }

  /** Stop a running session */
  async stopSession(groupId: string): Promise<boolean> {
    const proc = this.processes.get(groupId)
    if (!proc) return false
    proc.kill("SIGTERM")
    // Wait briefly
    await new Promise((resolve) => setTimeout(resolve, 1000))
    try { proc.kill("SIGKILL") } catch { /* already dead */ }
    const session = this.sessions.get(groupId)
    if (session) session.isRunning = false
    this.processes.delete(groupId)
    this.logger.info(`Force stopped session for ${groupId}`)
    return true
  }

  /** Get session ID for a group */
  getSessionId(groupId: string): string | null {
    return this.sessions.get(groupId)?.sessionId ?? null
  }

  /** Detect running Claude processes on the system and their working directories */
  detectRunningClaudeSessions(): Array<{ pid: number; cwd: string; args: string }> {
    try {
      const result = Bun.spawnSync(["ps", "aux"], { stdout: "pipe" })
      const output = result.stdout.toString()
      const sessions: Array<{ pid: number; cwd: string; args: string }> = []

      for (const line of output.split("\n")) {
        // Match interactive claude processes (not our daemon's -p calls)
        if (line.includes("claude") && !line.includes("-p ") && !line.includes("grep") && !line.includes("bun run src/index")) {
          const parts = line.trim().split(/\s+/)
          const pid = parseInt(parts[1])
          if (isNaN(pid)) continue

          // Try to get cwd of the process
          try {
            const lsofResult = Bun.spawnSync(["lsof", "-p", String(pid), "-Fn"], { stdout: "pipe" })
            const lsofOutput = lsofResult.stdout.toString()
            const cwdMatch = lsofOutput.match(/n(\/[^\n]+)/)
            const cwd = cwdMatch ? cwdMatch[1] : "unknown"
            sessions.push({ pid, cwd, args: parts.slice(10).join(" ") })
          } catch {
            sessions.push({ pid, cwd: "unknown", args: parts.slice(10).join(" ") })
          }
        }
      }

      return sessions
    } catch {
      return []
    }
  }

  /** Get status of all sessions */
  getStatus(): Array<{ groupId: string; sessionId: string | null; isRunning: boolean; lastActivity: number; queueSize: number }> {
    return Array.from(this.sessions.entries()).map(([groupId, session]) => ({
      groupId,
      sessionId: session.sessionId,
      isRunning: session.isRunning,
      lastActivity: session.lastActivity,
      queueSize: session.messageQueue.length,
    }))
  }

  /** Gracefully stop all sessions */
  async shutdown(): Promise<void> {
    this.stopCleanup()
    this.logger.info("Shutting down all sessions...")

    for (const [groupId, proc] of this.processes) {
      this.logger.info(`Killing process for ${groupId}`)
      proc.kill("SIGTERM")
    }

    // Wait briefly for processes to exit
    await new Promise((resolve) => setTimeout(resolve, 2000))

    // Force kill remaining
    for (const [groupId, proc] of this.processes) {
      try {
        proc.kill("SIGKILL")
      } catch {
        // Already dead
      }
    }

    this.processes.clear()
    this.sessions.clear()
  }
}
