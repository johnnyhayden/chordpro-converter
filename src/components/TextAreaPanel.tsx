"use client";

interface TextAreaPanelProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

export default function TextAreaPanel({
  label,
  placeholder,
  value,
  onChange,
}: TextAreaPanelProps) {
  return (
    <div className="flex flex-col flex-1 min-h-0">
      <label className="text-sm font-semibold text-gray-300 mb-1">
        {label}
      </label>
      <textarea
        className="flex-1 w-full p-3 bg-gray-900 text-gray-100 border border-gray-700 rounded-lg font-mono text-sm resize-none focus:outline-none focus:border-blue-500 placeholder-gray-600"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
      />
    </div>
  );
}
