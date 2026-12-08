import React, { forwardRef, useEffect, useRef, useState } from "react";
import { formatBS } from "../../core/formatter";
import { isValidBSDate } from "../../core/compare";
import type { DateInputProps } from "../types";

export const DateInput = forwardRef<HTMLInputElement, DateInputProps>(
  function DateInput(
    {
      id,
      name,
      value,
      onChange,
      onClick,
      onFocus,
      onBlur,
      onKeyDown,
      placeholder = "YYYY-MM-DD",
      disabled = false,
      readOnly = false,
      required = false,
      format = "YYYY-MM-DD",
      locale = "en",
      separator,
      className,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-expanded": ariaExpanded,
      "aria-haspopup": ariaHasPopup,
      "data-clearable": dataClearable,
    },
    ref,
  ) {
    const isFocusedRef = useRef(false);

    const formatValue = (v: typeof value) =>
      v && isValidBSDate(v) ? formatBS(v, { format, locale, separator }) : "";

    const [inputValue, setInputValue] = useState<string>(() =>
      formatValue(value),
    );

    // Only sync formatted text from external value changes when not actively typing,
    // so editing/backspacing in the input never jumps the cursor or rewrites mid-keystroke.
    useEffect(() => {
      if (isFocusedRef.current) return;
      if (value && isValidBSDate(value)) {
        setInputValue(formatBS(value, { format, locale, separator }));
      } else if (value === null || value === undefined) {
        setInputValue("");
      }
    }, [value, format, locale, separator]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const next = e.target.value;
      setInputValue(next);
      onChange?.(next);
    };

    const handleFocus = () => {
      isFocusedRef.current = true;
      onFocus?.();
    };

    const handleBlur = () => {
      isFocusedRef.current = false;
      setInputValue(formatValue(value));
      onBlur?.();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        setInputValue(formatValue(value));
      }
      onKeyDown?.(e);
    };

    return (
      <input
        ref={ref}
        id={id}
        name={name}
        type="text"
        autoComplete="off"
        value={inputValue}
        onChange={handleChange}
        onClick={onClick}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        required={required}
        className={className}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-expanded={ariaExpanded}
        aria-haspopup={ariaHasPopup}
        data-clearable={dataClearable}
      />
    );
  },
);
