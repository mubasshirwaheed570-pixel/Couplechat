import type { ChatMessage } from "../types/chat";
import { formatMessageTime } from "../utils/timing";
import { DoubleTickIcon } from "./DoubleTickIcon";

interface ChatBubbleProps {
  message: ChatMessage;
  isFirstInGroup: boolean;
}

export function ChatBubble({ message, isFirstInGroup }: ChatBubbleProps) {
  const isOutgoing = message.sender === "user";

  return (
    <div
      className={`flex w-full ${isOutgoing ? "justify-end" : "justify-start"} ${
        isFirstInGroup ? "mt-2.5" : "mt-1"
      }`}
    >
      <div
        className={`relative max-w-[82%] sm:max-w-[70%] lg:max-w-[60%] px-3 pt-2 pb-1.5 shadow-[0_1px_1px_rgba(11,20,26,0.12)] ${
          isOutgoing
            ? `bg-[#d9fdd3] text-[#111b21] ${
                isFirstInGroup ? "rounded-lg rounded-tr-none" : "rounded-lg"
              }`
            : `bg-white text-[#111b21] ${
                isFirstInGroup ? "rounded-lg rounded-tl-none" : "rounded-lg"
              }`
        }`}
      >
        {isFirstInGroup && (
          <span
            aria-hidden="true"
            className={`absolute top-0 w-2.5 h-3 ${
              isOutgoing
                ? "-right-2 bg-[#d9fdd3] [clip-path:polygon(0_0,100%_0,0_100%)]"
                : "-left-2 bg-white [clip-path:polygon(0_0,100%_0,100%_100%)]"
            }`}
          />
        )}

        <p className="text-[14.5px] leading-[1.42] whitespace-pre-wrap break-words">
          {message.text}
          <span className="inline-block w-16 align-bottom" aria-hidden="true" />
        </p>

        <div className="flex items-center justify-end gap-1 -mt-3.5 ml-3 select-none">
          <span className="text-[11px] leading-none text-[#667781] tabular-nums">
            {formatMessageTime(message.timestampMs)}
          </span>
          {isOutgoing && <DoubleTickIcon status={message.status} />}
        </div>
      </div>
    </div>
  );
}

export function TypingBubble() {
  return (
    <div className="flex justify-start mt-2.5" aria-live="polite" aria-label="Aamna is typing">
      <div className="relative bg-white px-4 py-3 rounded-lg rounded-tl-none shadow-[0_1px_1px_rgba(11,20,26,0.12)] flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="absolute top-0 -left-2 w-2.5 h-3 bg-white [clip-path:polygon(0_0,100%_0,100%_100%)]"
        />
        <span className="w-2 h-2 rounded-full bg-[#667781] typing-dot" />
        <span className="w-2 h-2 rounded-full bg-[#667781] typing-dot" />
        <span className="w-2 h-2 rounded-full bg-[#667781] typing-dot" />
      </div>
    </div>
  );
}
