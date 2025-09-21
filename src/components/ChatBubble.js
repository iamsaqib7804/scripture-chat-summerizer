import React from "react";
import { motion } from "framer-motion";

export default function ChatBubble({ text, isUser, isSystem }) {
  const lines = text.split("\n").filter((line) => line.trim() !== "");

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`flex ${isUser ? "justify-end" : "justify-start"} w-full`}
    >
      <div
        className={`max-w-full px-4 py-3 rounded-xl text-sm break-words shadow-md ${
          isUser
            ? "bg-blue-600 text-white rounded-br-none border border-blue-500/30"
            : isSystem
            ? "bg-gray-700 text-gray-300 rounded-lg border border-gray-600/50 italic"
            : "bg-gray-800 text-gray-200 rounded-bl-none border border-gray-700/50"
        }`}
      >
        {lines.map((line, idx) => (
          <p key={idx} className="mb-1">
            {line}
          </p>
        ))}
      </div>
    </motion.div>
  );
}