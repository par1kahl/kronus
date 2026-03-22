import { Bot, InlineKeyboard, type Context } from "grammy"
import type { QuestionPayload, QueuedMessage } from "./types"
import { loadAccess, loadProjects, Logger } from "./config"
import { SessionManager, type SessionCallbacks } from "./session-manager"
import { chunkText } from "./stream-parser"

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

    // Handle photos with captions
    this.bot.on("message:photo", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const chatType = ctx.chat.type
      const senderId = String(ctx.from.id)

      if (!this.gate(chatId, chatType, senderId, ctx)) return

      const caption = ctx.message.caption ?? "Analyze this image"
      const queuedMessage: QueuedMessage = {
        text: `[Photo attached] ${caption}`,
        chatId: ctx.chat.id,
        messageId: ctx.message.message_id,
        fromId: ctx.from.id,
        timestamp: Date.now(),
      }

      await this.sessionManager.handleMessage(chatId, queuedMessage)
    })

    // Handle /status command
    this.bot.command("status", async (ctx) => {
      const chatId = String(ctx.chat.id)
      const senderId = String(ctx.from.id)

      if (!this.gate(chatId, ctx.chat.type, senderId, ctx)) return

      const sessions = this.sessionManager.getStatus()
      if (sessions.length === 0) {
        await ctx.reply("No active sessions.")
        return
      }

      const projects = loadProjects()
      const lines = sessions.map((s) => {
        const project = projects.projects[s.groupId]
        const name = project?.name ?? "unknown"
        const status = s.isRunning ? "running" : "idle"
        const age = Math.round((Date.now() - s.lastActivity) / 1000)
        return `- **${name}**: ${status} (${age}s ago, ${s.queueSize} queued)`
      })

      await ctx.reply(`**Active Sessions:**\n${lines.join("\n")}`, {
        parse_mode: "Markdown",
      })
    })

    // Handle /help command
    this.bot.command("help", async (ctx) => {
      await ctx.reply(
        "**Kronus Daemon**\n\n" +
        "Send a message in a mapped group to start a Claude session.\n\n" +
        "**Commands:**\n" +
        "/status — Show active sessions\n" +
        "/help — Show this help\n\n" +
        "Each group is mapped to a project directory. Claude works on the project and responds here.",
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
