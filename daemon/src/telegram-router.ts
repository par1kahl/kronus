import { Bot, InlineKeyboard, type Context } from "grammy"
import type { QuestionPayload, QueuedMessage } from "./types"
import { loadAccess, loadProjects, updateProjectConfig, addAllowedTool, getInboxDir, Logger } from "./config"
import { SessionManager, type SessionCallbacks } from "./session-manager"
import { chunkText } from "./stream-parser"
import { writeFileSync } from "fs"
import { join, extname } from "path"

/** Pending question awaiting user response */
interface PendingQuestion {
  groupId: string
  question: QuestionPayload
  resolve: (answer: string) => void
  timeout: ReturnType<typeof setTimeout>
  messageId: number
}

export class TelegramRouter {
  private bot: Bot
  private sessionManager: SessionManager
  private logger: Logger
  private pendingQuestions: Map<string, PendingQuestion> = new Map()
  private statusMessages: Map<string, number> = new Map()

  constructor(botToken: string, logger: Logger, sessionTimeoutMs: number) {
    this.bot = new Bot(botToken)
    this.logger = logger

    const callbacks: SessionCallbacks = {
      onText: this.handleText.bind(this),
      onStatus: this.handleStatus.bind(this),
      onQuestion: this.handleQuestion.bind(this),
      onError: this.handleError.bind(this),
      onSessionEnd: this.handleSessionEnd.bind(this),
    }

    this.sessionManager = new SessionManager(callbacks, logger, sessionTimeoutMs)
    this.setupHandlers()
  }

  /** Set up grammy message handlers */
  private setupHandlers(): void {
    // Handle callback queries (inline button presses)
    this.bot.on("callback_query:data", async (ctx) => {
      const chatId = String(ctx.chat?.id ?? "")
      const pending = this.pendingQuestions.get(chatId)

      if (!pending) {
        await ctx.answerCallbackQuery({ text: "No active question." })
        return
      }

      const data = ctx.callbackQuery.data
      if (data.startsWith("answer_")) {
        const idx = parseInt(data.split("_")[1])
        const option = pending.question.options[idx]
        if (option) {
          clearTimeout(pending.timeout)
          this.pendingQuestions.delete(chatId)
          await ctx.answerCallbackQuery({ text: `Selected: ${option.label}` })
          await ctx.editMessageReplyMarkup({ reply_markup: undefined })
          pending.resolve(option.label)
        }
      }
    })

    // Handle text messages
    this.bot.on("message:text", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const chatType = ctx.chat.type
      const senderId = String(ctx.from.id)
      const messageText = ctx.message.text

      // Gate: check access
      if (!this.gate(chatId, chatType, senderId, ctx)) {
        return
      }

      // Check if this is an answer to a pending question
      const pending = this.pendingQuestions.get(chatId)
      if (pending) {
        clearTimeout(pending.timeout)
        this.pendingQuestions.delete(chatId)
        pending.resolve(messageText)
        return
      }

      // Route to session manager
      const queuedMessage: QueuedMessage = {
        text: messageText,
        chatId: ctx.chat.id,
        messageId: ctx.message.message_id,
        fromId: ctx.from.id,
        timestamp: Date.now(),
      }

      // Send acknowledgment reaction
      try {
        await ctx.react("👀")
      } catch {
        // Reaction may fail in some chat types
      }

      await this.sessionManager.handleMessage(chatId, queuedMessage)
    })

    // Handle photos — download and pass to Claude
    this.bot.on("message:photo", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const chatType = ctx.chat.type
      const senderId = String(ctx.from.id)

      if (!this.gate(chatId, chatType, senderId, ctx)) return

      try {
        // Get the highest resolution photo
        const photos = ctx.message.photo
        const photo = photos[photos.length - 1]
        const file = await ctx.api.getFile(photo.file_id)
        const fileUrl = `https://api.telegram.org/file/bot${this.bot.token}/${file.file_path}`

        // Download to project inbox
        const inboxDir = getInboxDir(chatId)
        const ext = extname(file.file_path ?? ".jpg") || ".jpg"
        const filename = `photo_${Date.now()}${ext}`
        const localPath = join(inboxDir, filename)

        const response = await fetch(fileUrl)
        const buffer = await response.arrayBuffer()
        writeFileSync(localPath, Buffer.from(buffer))

        this.logger.info(`Downloaded photo to ${localPath}`)

        const caption = ctx.message.caption ?? "Analyze this image"
        const queuedMessage: QueuedMessage = {
          text: `I uploaded a photo to ${localPath}. ${caption}`,
          chatId: ctx.chat.id,
          messageId: ctx.message.message_id,
          fromId: ctx.from.id,
          timestamp: Date.now(),
        }

        await ctx.react("👀")
        await this.sessionManager.handleMessage(chatId, queuedMessage)
      } catch (error) {
        this.logger.error(`Failed to download photo: ${error}`)
        await ctx.reply("Failed to download photo.")
      }
    })

    // Handle documents — download and pass to Claude
    this.bot.on("message:document", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const chatType = ctx.chat.type
      const senderId = String(ctx.from.id)

      if (!this.gate(chatId, chatType, senderId, ctx)) return

      try {
        const doc = ctx.message.document
        const file = await ctx.api.getFile(doc.file_id)
        const fileUrl = `https://api.telegram.org/file/bot${this.bot.token}/${file.file_path}`

        const inboxDir = getInboxDir(chatId)
        const filename = doc.file_name ?? `file_${Date.now()}`
        const localPath = join(inboxDir, filename)

        const response = await fetch(fileUrl)
        const buffer = await response.arrayBuffer()
        writeFileSync(localPath, Buffer.from(buffer))

        this.logger.info(`Downloaded document to ${localPath} (${doc.file_name}, ${doc.file_size} bytes)`)

        const caption = ctx.message.caption ?? `I uploaded ${doc.file_name ?? "a file"}. Analyze it.`
        const queuedMessage: QueuedMessage = {
          text: `I uploaded a file to ${localPath} (${doc.file_name ?? "unknown"}, ${doc.file_size ?? 0} bytes). ${caption}`,
          chatId: ctx.chat.id,
          messageId: ctx.message.message_id,
          fromId: ctx.from.id,
          timestamp: Date.now(),
        }

        await ctx.react("👀")
        await this.sessionManager.handleMessage(chatId, queuedMessage)
      } catch (error) {
        this.logger.error(`Failed to download document: ${error}`)
        await ctx.reply("Failed to download file.")
      }
    })

    // ─── Session Control Commands ──────────────────────────────────

    // /mode <plan|accept|default|dontask|bypass> — switch permission mode
    this.bot.command("mode", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const arg = ctx.match?.trim().toLowerCase()
      const modeMap: Record<string, string> = {
        plan: "plan",
        accept: "acceptEdits",
        acceptedits: "acceptEdits",
        default: "default",
        dontask: "dontAsk",
        bypass: "bypassPermissions",
        auto: "auto",
      }

      const mode = modeMap[arg ?? ""]
      if (!mode) {
        await ctx.reply(
          "Usage: /mode <plan|accept|default|dontask|bypass|auto>\n\n" +
          "Current modes:\n" +
          "- plan — Claude plans but doesn't make changes\n" +
          "- accept — Auto-accept file edits\n" +
          "- default — Ask for permission on dangerous ops\n" +
          "- dontask — Don't ask, just do\n" +
          "- bypass — Skip all permission checks\n" +
          "- auto — Let Claude decide"
        )
        return
      }

      const updated = updateProjectConfig(chatId, "permissionMode", mode)
      if (updated) {
        this.sessionManager.setPermissionMode(chatId, mode)
        await ctx.reply(`Permission mode set to: ${mode}\nTakes effect on next message.`)
      } else {
        await ctx.reply("This group is not mapped to a project. Use kronus-init first.")
      }
    })

    // /new — start a fresh session (discard current --resume chain)
    this.bot.command("new", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const reset = this.sessionManager.resetSession(chatId)
      if (reset) {
        await ctx.reply("Session reset. Next message starts a fresh conversation.")
      } else {
        await ctx.reply("Cannot reset — a session is currently running. Use /stop first.")
      }
    })

    // /stop — stop the current running session
    this.bot.command("stop", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const stopped = await this.sessionManager.stopSession(chatId)
      if (stopped) {
        await ctx.reply("Session stopped.")
      } else {
        await ctx.reply("No running session to stop.")
      }
    })

    // /sessions — list all active sessions across groups
    this.bot.command("sessions", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const sessions = this.sessionManager.getStatus()
      const projects = loadProjects()

      if (sessions.length === 0) {
        await ctx.reply("No active daemon sessions.")
        return
      }

      const lines = sessions.map((s) => {
        const project = projects.projects[s.groupId]
        const name = project?.name ?? "unknown"
        const status = s.isRunning ? "running" : "idle"
        const age = Math.round((Date.now() - s.lastActivity) / 1000)
        const sid = s.sessionId ? s.sessionId.slice(0, 8) + "..." : "none"
        return `- *${name}*: ${status} (${age}s ago, session: ${sid}, queued: ${s.queueSize})`
      })

      // Also detect terminal Claude sessions
      const terminalSessions = this.sessionManager.detectRunningClaudeSessions()
      let terminalLines = ""
      if (terminalSessions.length > 0) {
        terminalLines = "\n\n*Terminal Sessions:*\n" +
          terminalSessions.map((s) => `- PID ${s.pid}: ${s.cwd}`).join("\n")
      }

      await ctx.reply(
        `*Daemon Sessions:*\n${lines.join("\n")}${terminalLines}`,
        { parse_mode: "Markdown" }
      )
    })

    // /resume <session_id> — attach to an existing session
    this.bot.command("resume", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const sessionId = ctx.match?.trim()
      if (!sessionId) {
        // Show current session ID
        const currentId = this.sessionManager.getSessionId(chatId)
        if (currentId) {
          await ctx.reply(`Current session: \`${currentId}\`\n\nUsage: /resume <session_id>`, { parse_mode: "Markdown" })
        } else {
          await ctx.reply("No active session. Usage: /resume <session_id>")
        }
        return
      }

      this.sessionManager.setSessionId(chatId, sessionId)
      await ctx.reply(`Attached to session: \`${sessionId}\`\nNext message will resume this session.`, { parse_mode: "Markdown" })
    })

    // ─── Permission Commands ───────────────────────────────────────

    // /trust <tool> — permanently add a tool to this project's allowedTools
    this.bot.command("trust", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const tool = ctx.match?.trim()
      if (!tool) {
        const project = loadProjects().projects[chatId]
        const tools = project?.allowedTools?.join(", ") ?? "none"
        await ctx.reply(
          `Usage: /trust <tool_name>\n\n` +
          `Current allowed tools: ${tools}\n\n` +
          `Common tools: Read, Write, Edit, Glob, Grep, Bash, WebSearch, WebFetch`
        )
        return
      }

      const added = addAllowedTool(chatId, tool)
      if (added) {
        await ctx.reply(`Added "${tool}" to allowed tools. Takes effect on next message.`)
      } else {
        await ctx.reply("This group is not mapped to a project.")
      }
    })

    // ─── Info Commands ─────────────────────────────────────────────

    // /status — show status of this group's session
    this.bot.command("status", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)
      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const sessions = this.sessionManager.getStatus()
      const thisSession = sessions.find((s) => s.groupId === chatId)
      const project = loadProjects().projects[chatId]

      if (!project) {
        await ctx.reply("This group is not mapped to a project.")
        return
      }

      const status = thisSession?.isRunning ? "running" : "idle"
      const sid = thisSession?.sessionId ? thisSession.sessionId.slice(0, 8) + "..." : "none"
      const age = thisSession ? Math.round((Date.now() - thisSession.lastActivity) / 1000) + "s ago" : "never"

      await ctx.reply(
        `*${project.name}*\n` +
        `Path: \`${project.path}\`\n` +
        `Mode: ${project.permissionMode}\n` +
        `Tools: ${project.allowedTools.join(", ")}\n` +
        `Status: ${status}\n` +
        `Session: ${sid}\n` +
        `Last activity: ${age}`,
        { parse_mode: "Markdown" }
      )
    })

    // /help command
    this.bot.command("help", async (ctx) => {
      await ctx.reply(
        "*Kronus Daemon v4.1*\n\n" +
        "Send a message to start a Claude session for this project.\n\n" +
        "*Session Control:*\n" +
        "/mode <plan|accept|default> — Switch permission mode\n" +
        "/new — Start fresh session\n" +
        "/stop — Stop running session\n" +
        "/resume <id> — Attach to existing session\n" +
        "/sessions — List all sessions\n\n" +
        "*Permissions:*\n" +
        "/trust <tool> — Add tool to allowed list\n\n" +
        "*Info:*\n" +
        "/status — This group's session info\n" +
        "/help — This message\n\n" +
        "*Files:*\n" +
        "Send photos or documents — they get downloaded and passed to Claude.",
        { parse_mode: "Markdown" }
      )
    })
  }

  /** Access control gate — mirrors the Telegram plugin's logic */
  private gate(chatId: string, chatType: string, senderId: string, ctx: Context): boolean {
    const access = loadAccess()

    if (access.dmPolicy === "disabled") return false

    if (chatType === "private") {
      if (access.allowFrom.includes(senderId)) return true
      this.logger.info(`Blocked DM from unknown sender: ${senderId}`)
      return false
    }

    if (chatType === "group" || chatType === "supergroup") {
      const groupPolicy = access.groups[chatId]
      if (!groupPolicy) {
        this.logger.debug(`Message from unmapped group: ${chatId}`)
        return false
      }

      const groupAllowFrom = groupPolicy.allowFrom ?? []
      if (groupAllowFrom.length > 0 && !groupAllowFrom.includes(senderId)) {
        return false
      }

      // Check mention requirement
      if (groupPolicy.requireMention) {
        const mentioned = this.isMentioned(ctx, access.mentionPatterns)
        if (!mentioned) return false
      }

      return true
    }

    return false
  }

  /** Check if bot is mentioned in the message */
  private isMentioned(ctx: Context, extraPatterns?: string[]): boolean {
    const entities = ctx.message?.entities ?? ctx.message?.caption_entities ?? []
    const text = ctx.message?.text ?? ctx.message?.caption ?? ""
    const botInfo = this.bot.botInfo

    for (const entity of entities) {
      if (entity.type === "mention") {
        const mentioned = text.slice(entity.offset, entity.offset + entity.length)
        if (botInfo && mentioned.toLowerCase() === `@${botInfo.username}`.toLowerCase()) {
          return true
        }
      }
    }

    // Reply to bot's message counts as mention
    if (botInfo && ctx.message?.reply_to_message?.from?.id === botInfo.id) {
      return true
    }

    // Custom patterns
    for (const pattern of extraPatterns ?? []) {
      try {
        if (new RegExp(pattern, "i").test(text)) return true
      } catch {
        // Invalid regex, skip
      }
    }

    return false
  }

  /** Callback: send text response to Telegram */
  private async handleText(groupId: string, text: string): Promise<void> {
    const chatId = parseInt(groupId)
    if (isNaN(chatId)) return

    // Clean up any status message
    await this.deleteStatusMessage(groupId)

    const chunks = chunkText(text)
    for (const chunk of chunks) {
      try {
        await this.bot.api.sendMessage(chatId, chunk, {
          parse_mode: "Markdown",
        })
      } catch {
        // Retry without markdown if parsing fails
        try {
          await this.bot.api.sendMessage(chatId, chunk)
        } catch (error) {
          this.logger.error(`Failed to send message to ${groupId}: ${error}`)
        }
      }
    }
  }

  /** Callback: send/update status message */
  private async handleStatus(groupId: string, status: string): Promise<void> {
    const chatId = parseInt(groupId)
    if (isNaN(chatId)) return

    const existingMsgId = this.statusMessages.get(groupId)

    try {
      if (existingMsgId) {
        // Edit existing status message
        await this.bot.api.editMessageText(chatId, existingMsgId, `⏳ ${status}`)
      } else {
        // Send new status message
        const msg = await this.bot.api.sendMessage(chatId, `⏳ ${status}`)
        this.statusMessages.set(groupId, msg.message_id)
      }
    } catch {
      // Status updates are best-effort
    }
  }

  /** Callback: handle interactive question from Claude */
  private async handleQuestion(groupId: string, question: QuestionPayload): Promise<string> {
    const chatId = parseInt(groupId)
    if (isNaN(chatId)) return ""

    // Clean up status message
    await this.deleteStatusMessage(groupId)

    return new Promise<string>(async (resolve) => {
      // Build inline keyboard
      const keyboard = new InlineKeyboard()

      question.options.forEach((opt, idx) => {
        const letter = String.fromCharCode(65 + idx) // A, B, C, D
        keyboard.text(`${letter}: ${opt.label}`, `answer_${idx}`)
        if ((idx + 1) % 2 === 0) keyboard.row()
      })

      // Format question text
      let questionText = `**Claude is asking:**\n${question.question}`
      if (question.options.length > 0) {
        questionText += "\n"
        question.options.forEach((opt, idx) => {
          const letter = String.fromCharCode(65 + idx)
          questionText += `\n**${letter}.** ${opt.label}`
          if (opt.description) questionText += ` — ${opt.description}`
        })
        questionText += "\n\n_Tap a button or type a custom answer._"
      } else {
        questionText += "\n\n_Type your answer:_"
      }

      try {
        const msg = await this.bot.api.sendMessage(chatId, questionText, {
          parse_mode: "Markdown",
          reply_markup: question.options.length > 0 ? keyboard : undefined,
        })

        // Set up timeout (2 minutes)
        const timeout = setTimeout(() => {
          this.pendingQuestions.delete(groupId)
          this.bot.api.editMessageText(chatId, msg.message_id, questionText + "\n\n⏰ _Timed out — Claude will decide automatically._", {
            parse_mode: "Markdown",
          }).catch(() => {})
          resolve("")
        }, 120_000)

        this.pendingQuestions.set(groupId, {
          groupId,
          question,
          resolve,
          timeout,
          messageId: msg.message_id,
        })
      } catch (error) {
        this.logger.error(`Failed to send question to ${groupId}: ${error}`)
        resolve("")
      }
    })
  }

  /** Callback: send error message */
  private async handleError(groupId: string, error: string): Promise<void> {
    const chatId = parseInt(groupId)
    if (isNaN(chatId)) return

    await this.deleteStatusMessage(groupId)

    try {
      await this.bot.api.sendMessage(chatId, `❌ ${error}`)
    } catch {
      this.logger.error(`Failed to send error to ${groupId}: ${error}`)
    }
  }

  /** Callback: session ended */
  private handleSessionEnd(groupId: string, sessionId: string | null): void {
    this.deleteStatusMessage(groupId)
    this.logger.info(`Session ended for ${groupId} (session: ${sessionId ?? "none"})`)
  }

  /** Delete the status message for a group */
  private async deleteStatusMessage(groupId: string): Promise<void> {
    const msgId = this.statusMessages.get(groupId)
    if (!msgId) return

    const chatId = parseInt(groupId)
    try {
      await this.bot.api.deleteMessage(chatId, msgId)
    } catch {
      // Best effort
    }
    this.statusMessages.delete(groupId)
  }

  /** Start the bot and session manager */
  async start(): Promise<void> {
    this.logger.info("Starting Telegram router...")

    // Get bot info
    const botInfo = await this.bot.api.getMe()
    this.logger.info(`Bot connected: @${botInfo.username} (${botInfo.id})`)

    // Start session cleanup
    this.sessionManager.startCleanup()

    // Start polling
    this.bot.start({
      onStart: () => {
        this.logger.info("Bot polling started")
      },
    })
  }

  /** Gracefully stop the bot and all sessions */
  async stop(): Promise<void> {
    this.logger.info("Stopping Telegram router...")

    // Cancel pending questions
    for (const [, pending] of this.pendingQuestions) {
      clearTimeout(pending.timeout)
      pending.resolve("")
    }
    this.pendingQuestions.clear()

    // Stop sessions
    await this.sessionManager.shutdown()

    // Stop bot
    this.bot.stop()

    this.logger.info("Telegram router stopped")
  }
}
