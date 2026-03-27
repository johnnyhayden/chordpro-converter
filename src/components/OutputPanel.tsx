"use client";

import { useState } from "react";

interface OutputPanelProps {
  label: string;
  value: string;
}

export default function OutputPanel({ label, value }: OutputPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!value) return;
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-semibold text-gray-300">{label}</label>
        <button
          onClick={handleCopy}
          disabled={!value}
          className="text-xs px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white rounded transition-colors"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <textarea
        className="flex-1 w-full p-3 bg-gray-950 text-green-400 border border-gray-700 rounded-lg font-mono text-sm resize-none focus:outline-none"
        value={value}
        readOnly
        spellCheck={false}
      />
    </div>
  );
}
