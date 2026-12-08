'use client';

import React from 'react';

interface EMIInputProps {
  id: string;
  label: string;
  value: number | string;
  onChange: (value: string) => void;
  type?: 'number' | 'text' | 'date';
  min?: number;
  max?: number;
  step?: number | string;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  error?: string;
  helperText?: string;
  showSlider?: boolean;
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  onSliderChange?: (value: number) => void;
}

export function EMIInput({
  id,
  label,
  value,
  onChange,
  type = 'number',
  min,
  max,
  step,
  prefix,
  suffix,
  placeholder,
  error,
  helperText,
  showSlider = false,
  sliderMin = 0,
  sliderMax = 100,
  sliderStep = 1,
  onSliderChange,
}: EMIInputProps) {
  const numericVal = typeof value === 'number' ? value : parseFloat(value) || 0;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-sm font-semibold text-[#0b1f3a]"
        >
          {label}
        </label>
        {helperText && (
          <span className="text-xs font-medium text-slate-500">
            {helperText}
          </span>
        )}
      </div>

      <div
        className={`flex items-center overflow-hidden rounded-xl border bg-white transition focus-within:ring-2 ${
          error
            ? 'border-rose-400 focus-within:border-rose-500 focus-within:ring-rose-100'
            : 'border-slate-200 focus-within:border-blue-600 focus-within:ring-blue-100'
        }`}
      >
        {prefix && (
          <span className="border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-600 select-none">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          className="w-full bg-transparent px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 tabular-nums"
        />
        {suffix && (
          <span className="border-l border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-600 select-none">
            {suffix}
          </span>
        )}
      </div>

      {showSlider && onSliderChange && (
        <input
          type="range"
          min={sliderMin}
          max={sliderMax}
          step={sliderStep}
          value={Math.min(sliderMax, Math.max(sliderMin, numericVal))}
          onChange={(e) => onSliderChange(parseFloat(e.target.value))}
          aria-label={`${label} slider`}
          className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
        />
      )}

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
