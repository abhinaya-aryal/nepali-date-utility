import { forwardRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  autoUpdate,
  autoPlacement,
  flip,
  offset,
  shift,
  useFloating,
} from "@floating-ui/react-dom";
import type { BSDate } from "../../core/types";
import { todayBS } from "../../core/converter";
import {
  isAfter,
  isBefore,
  isDateInRange,
  isValidBSDate,
} from "../../core/compare";
import { parseBS } from "../../core/formatter";
import { cn } from "../cn";
import { Calendar } from "./Calendar";
import { DateInput } from "./DateInput";
import type { NepaliDatePickerProps } from "../types";

export const NepaliDatePicker = forwardRef<
  HTMLInputElement,
  NepaliDatePickerProps
>(function NepaliDatePicker(
  {
    value,
    defaultValue = null,
    onChange,
    minDate,
    maxDate,
    format = "YYYY-MM-DD",
    locale = "en",
    separator,
    id,
    name,
    placeholder = "YYYY-MM-DD",
    disabled = false,
    readOnly = false,
    required = false,
    clearable = false,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy,
    position = "bottom",
    portal = true,
    portalContainer,
    open: controlledOpen,
    onOpenChange,
    unstyled = false,
    className,
    classNames,
  },
  ref,
) {
  const isControlledValue = value !== undefined;
  const isControlledOpen = controlledOpen !== undefined;

  const [internalValue, setInternalValue] = useState<BSDate | null>(
    isControlledValue ? value : defaultValue,
  );
  const selectedDate = isControlledValue ? value : internalValue;

  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = isControlledOpen ? controlledOpen : internalOpen;

  const [viewDate, setViewDate] = useState<BSDate>(() => {
    if (selectedDate && isValidBSDate(selectedDate)) return selectedDate;
    const today = todayBS();
    if (minDate && isValidBSDate(minDate) && isBefore(today, minDate)) {
      return minDate;
    }
    if (maxDate && isValidBSDate(maxDate) && isAfter(today, maxDate)) {
      return maxDate;
    }
    return today;
  });

  const setOpen = (next: boolean) => {
    if (!isControlledOpen) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (selectedDate && isValidBSDate(selectedDate)) {
      setViewDate(selectedDate);
    }
  }, [selectedDate]);

  useEffect(() => {
    if ((disabled || readOnly) && isOpen) {
      setOpen(false);
    }
  }, [disabled, readOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  const isAuto = position === "auto";
  const placement = position === "top" ? "top-start" : "bottom-start";

  const middleware = isAuto
    ? [
        offset(4),
        autoPlacement({ alignment: "start" }),
        shift({ padding: 8 }),
      ]
    : [
        offset(4),
        ...(position === "top" ? [] : [flip()]),
        shift({ padding: 8 }),
      ];

  const {
    refs,
    floatingStyles,
    placement: finalPlacement,
    isPositioned,
  } = useFloating({
    open: isOpen,
    placement,
    middleware,
    whileElementsMounted: autoUpdate,
  });

  // Close popup on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const refEl = refs.reference.current;
      const floatEl = refs.floating.current;
      if (refEl instanceof Node && refEl.contains(target)) return;
      if (floatEl && floatEl.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, refs.reference, refs.floating]); // eslint-disable-line react-hooks/exhaustive-deps

  const commitDate = (next: BSDate | null) => {
    if (!isControlledValue) {
      setInternalValue(next);
    }
    if (next) {
      setViewDate(next);
    }
    onChange?.(next);
  };

  const handleDateSelect = (date: BSDate) => {
    commitDate(date);
    setOpen(false);
  };

  const handleClear = () => {
    if (disabled || readOnly) return;
    commitDate(null);
  };

  const handleInputFocus = () => {
    if (!disabled && !readOnly) {
      setOpen(true);
    }
  };

  const handleInputChange = (rawValue: string) => {
    if (rawValue.trim() === "" && clearable) {
      commitDate(null);
      return;
    }

    const parsed = parseBS(rawValue, { format, separator });
    if (parsed && isDateInRange(parsed, minDate, maxDate)) {
      commitDate(parsed);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (isOpen) {
        e.preventDefault();
        setOpen(false);
      }
    } else if (e.key === "ArrowDown" && !isOpen && !disabled && !readOnly) {
      e.preventDefault();
      setOpen(true);
    }
  };

  const showClear = clearable && Boolean(selectedDate) && !disabled && !readOnly;

  const popupNode = isOpen ? (
    <div
      ref={refs.setFloating}
      role="dialog"
      aria-modal="false"
      aria-label="Choose date"
      style={{
        ...floatingStyles,
        zIndex: 9999,
        visibility: isPositioned ? "visible" : "hidden",
      }}
      data-placement={finalPlacement}
      data-positioned={isPositioned ? "" : undefined}
      className={cn(!unstyled && "ndp-popup", classNames?.popup)}
    >
      <Calendar
        value={selectedDate}
        viewDate={viewDate}
        onSelect={handleDateSelect}
        onViewDateChange={setViewDate}
        minDate={minDate}
        maxDate={maxDate}
        locale={locale}
        unstyled={unstyled}
        classNames={classNames}
      />
    </div>
  ) : null;

  return (
    <div
      ref={refs.setReference}
      className={cn(!unstyled && "ndp-root", classNames?.root, className)}
    >
      <div
        className={cn(!unstyled && "ndp-input-wrapper", classNames?.inputWrapper)}
      >
        <DateInput
          ref={ref}
          id={id}
          name={name}
          value={selectedDate}
          onChange={handleInputChange}
          onClick={handleInputFocus}
          onFocus={handleInputFocus}
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          readOnly={readOnly}
          required={required}
          format={format}
          locale={locale}
          separator={separator}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          data-clearable={showClear ? "true" : undefined}
          className={cn(!unstyled && "ndp-input", classNames?.input)}
        />

        <div className={unstyled ? undefined : "ndp-actions"}>
          {showClear && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear date"
              className={cn(
                !unstyled && "ndp-clear-button",
                classNames?.clearButton,
              )}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
                className={unstyled ? undefined : "ndp-icon-sm"}
                aria-hidden="true"
              >
                <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={() => !disabled && !readOnly && setOpen(!isOpen)}
            disabled={disabled || readOnly}
            aria-label="Toggle calendar"
            aria-expanded={isOpen}
            aria-haspopup="dialog"
            className={cn(
              !unstyled && "ndp-toggle-button",
              classNames?.toggleButton,
            )}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className={unstyled ? undefined : "ndp-icon"}
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>
      </div>

      {popupNode &&
        (portal && typeof document !== "undefined"
          ? createPortal(popupNode, portalContainer ?? document.body)
          : popupNode)}
    </div>
  );
});
