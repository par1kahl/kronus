import type { StreamEvent, ResultEvent, AssistantEvent, ContentBlock, ToolUseBlock, QuestionPayload } from "./types"

/** Parse Claude Code stream-json (NDJSON) output line by line */
export async function* parseStream(
  stdout: ReadableStream<Uint8Array>
): AsyncGenerator<StreamEvent> {
  const reader = stdout.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split("\n")
      buffer = lines.pop() ?? ""

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          yield JSON.parse(trimmed) as StreamEvent
        } catch {
          // Skip malformed lines
        }
      }
    }

    // Process remaining buffer
    if (buffer.trim()) {
      try {
        yield JSON.parse(buffer.trim()) as StreamEvent
      } catch {
        // Skip malformed trailing data
      }
    }
  } finally {
    reader.releaseLock()
  }
}

/** Extract text content from an assistant message event */
export function extractText(event: AssistantEvent): string {
  const textBlocks = event.message.content.filter(
    (block): block is ContentBlock & { type: "text" } => block.type === "text"
  )
  return textBlocks.map((block) => block.text).join("")
}

/** Check if a stream event contains an AskUserQuestion tool call */
export function extractQuestion(event: AssistantEvent): QuestionPayload | null {
  const toolUseBlocks = event.message.content.filter(
    (block): block is ToolUseBlock => block.type === "tool_use" && block.name === "AskUserQuestion"
  )

  if (toolUseBlocks.length === 0) return null

  const toolInput = toolUseBlocks[0].input as { questions?: QuestionPayload[] }
  const questions = toolInput.questions
  if (!questions || questions.length === 0) return null

  return questions[0]
}

/** Extract tool use events for status updates */
export function extractToolUse(event: AssistantEvent): ToolUseBlock | null {
  const toolUseBlocks = event.message.content.filter(
    (block): block is ToolUseBlock => block.type === "tool_use"
  )
  return toolUseBlocks[0] ?? null
}

/** Check if event is a result (final response) */
export function isResult(event: StreamEvent): event is ResultEvent {
  return event.type === "result"
}

/** Check if event is an assistant message */
export function isAssistantMessage(event: StreamEvent): event is AssistantEvent {
  return event.type === "assistant"
}

/** Extract session_id from a result event */
export function extractSessionId(event: ResultEvent): string {
  return event.session_id
}

/** Format tool use as a human-readable status */
export function formatToolStatus(toolUse: ToolUseBlock): string {
  const name = toolUse.name
  const input = toolUse.input

  switch (name) {
    case "Bash": {
      const cmd = (input.command as string) ?? ""
      const shortCmd = cmd.length > 60 ? cmd.slice(0, 57) + "..." : cmd
      return `Running: \`${shortCmd}\``
    }
    case "Read":
      return `Reading: \`${input.file_path}\``
    case "Write":
      return `Writing: \`${input.file_path}\``
    case "Edit":
      return `Editing: \`${input.file_path}\``
    case "Glob":
      return `Searching: \`${input.pattern}\``
    case "Grep":
      return `Searching for: \`${input.pattern}\``
    default:
      return `Using: ${name}`
  }
}

/** Chunk long text for Telegram's 4096 char limit */
export function chunkText(text: string, maxLen: number = 4096): string[] {
  if (text.length <= maxLen) return [text]

  const chunks: string[] = []
  let remaining = text

  while (remaining.length > 0) {
    if (remaining.length <= maxLen) {
      chunks.push(remaining)
      break
    }

    // Try to split at paragraph boundary
    let splitAt = remaining.lastIndexOf("\n\n", maxLen)
    if (splitAt < maxLen * 0.3) {
      // Paragraph break too far back, try single newline
      splitAt = remaining.lastIndexOf("\n", maxLen)
    }
    if (splitAt < maxLen * 0.3) {
      // No good break point, hard cut
      splitAt = maxLen
    }

    chunks.push(remaining.slice(0, splitAt))
    remaining = remaining.slice(splitAt).trimStart()
  }

  return chunks
}
