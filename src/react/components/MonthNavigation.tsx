import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BS_MONTHS_EN,
  BS_MONTHS_NE,
  MIN_BS_YEAR,
  MAX_BS_YEAR,
} from "../../core/calendar-data";
import { isValidBSDate } from "../../core/compare";
import { toNepaliDigits } from "../../core/formatter";
import { cn } from "../cn";
import type { MonthNavigationProps } from "../types";

export const MonthNavigation: React.FC<MonthNavigationProps> = ({
  viewDate,
  locale = "en",
  minDate,
  maxDate,
  canGoPrev = viewDate.year > MIN_BS_YEAR || viewDate.month > 1,
  canGoNext = viewDate.year < MAX_BS_YEAR || viewDate.month < 12,
  onPrevMonth,
  onNextMonth,
  onSelectMonth,
  onSelectYear,
  unstyled = false,
  className,
}) => {
  const [openMenu, setOpenMenu] = useState<"month" | "year" | null>(null);
  const selectorsRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const monthNames = locale === "ne" ? BS_MONTHS_NE : BS_MONTHS_EN;

  const minYear =
    minDate && isValidBSDate(minDate)
      ? Math.max(MIN_BS_YEAR, minDate.year)
      : MIN_BS_YEAR;
  const maxYear =
    maxDate && isValidBSDate(maxDate)
      ? Math.min(MAX_BS_YEAR, maxDate.year)
      : MAX_BS_YEAR;

  const yearOptions = useMemo(
    () =>
      Array.from(
        { length: Math.max(0, maxYear - minYear + 1) },
        (_, i) => minYear + i,
      ),
    [minYear, maxYear],
  );

  // Scroll the currently selected option into the middle of the open menu
  // without scrolling the outer page.
  useEffect(() => {
    if (!openMenu || !menuRef.current) return;
    const menu = menuRef.current;
    const selected = menu.querySelector<HTMLElement>("[data-selected]");
    if (selected) {
      const targetTop =
        selected.offsetTop - menu.clientHeight / 2 + selected.offsetHeight / 2;
      menu.scrollTop = Math.max(0, targetTop);
    }
  }, [openMenu]);

  // Close open dropdown on outside click or Escape key (without dismissing parent dialog).
  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (
        selectorsRef.current &&
        !selectorsRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpenMenu(null);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [openMenu]);

  const isMonthDisabled = (monthNumber: number): boolean => {
    if (minDate && isValidBSDate(minDate)) {
      if (
        viewDate.year < minDate.year ||
        (viewDate.year === minDate.year && monthNumber < minDate.month)
      ) {
        return true;
      }
    }
    if (maxDate && isValidBSDate(maxDate)) {
      if (
        viewDate.year > maxDate.year ||
        (viewDate.year === maxDate.year && monthNumber > maxDate.month)
      ) {
        return true;
      }
    }
    return false;
  };

  const navBtnClass = unstyled ? undefined : "ndp-nav-button";
  const triggerBtnClass = unstyled ? undefined : "ndp-select-trigger";
  const menuClass = unstyled ? undefined : "ndp-select-menu";

  const chevronIcon = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className={unstyled ? undefined : "ndp-chevron"}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );

  return (
    <div className={cn(!unstyled && "ndp-header", className)}>
      <button
        type="button"
        onClick={onPrevMonth}
        disabled={!canGoPrev}
        className={navBtnClass}
        aria-label="Previous month"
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
            d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      <div
        ref={selectorsRef}
        className={unstyled ? undefined : "ndp-header-selectors"}
      >
        <div className={unstyled ? undefined : "ndp-select-wrapper"}>
          <button
            type="button"
            onClick={() =>
              setOpenMenu((cur) => (cur === "month" ? null : "month"))
            }
            aria-expanded={openMenu === "month"}
            aria-haspopup="listbox"
            className={triggerBtnClass}
          >
            <span>{monthNames[viewDate.month - 1]}</span>
            {chevronIcon}
          </button>

          {openMenu === "month" && (
            <div
              ref={menuRef}
              role="listbox"
              aria-label="Select month"
              className={menuClass}
            >
              {monthNames.map((month, index) => {
                const monthNumber = index + 1;
                const isSelected = viewDate.month === monthNumber;
                const disabled = isMonthDisabled(monthNumber);
                return (
                  <button
                    key={month}
                    type="button"
                    role="option"
                    disabled={disabled}
                    aria-selected={isSelected}
                    data-selected={isSelected ? "" : undefined}
                    onClick={() => {
                      if (disabled) return;
                      onSelectMonth(monthNumber);
                      setOpenMenu(null);
                    }}
                    className={unstyled ? undefined : "ndp-select-option"}
                  >
                    <span>{month}</span>
                    {isSelected && !unstyled && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="ndp-option-check"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className={unstyled ? undefined : "ndp-select-wrapper"}>
          <button
            type="button"
            onClick={() =>
              setOpenMenu((cur) => (cur === "year" ? null : "year"))
            }
            aria-expanded={openMenu === "year"}
            aria-haspopup="listbox"
            className={triggerBtnClass}
          >
            <span>
              {locale === "ne" ? toNepaliDigits(viewDate.year) : viewDate.year}
            </span>
            {chevronIcon}
          </button>

          {openMenu === "year" && (
            <div
              ref={menuRef}
              role="listbox"
              aria-label="Select year"
              data-align="end"
              className={menuClass}
            >
              {yearOptions.map((year) => {
                const isSelected = viewDate.year === year;
                return (
                  <button
                    key={year}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    data-selected={isSelected ? "" : undefined}
                    onClick={() => {
                      onSelectYear(year);
                      setOpenMenu(null);
                    }}
                    className={unstyled ? undefined : "ndp-select-option"}
                  >
                    <span>
                      {locale === "ne" ? toNepaliDigits(year) : year}
                    </span>
                    {isSelected && !unstyled && (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        className="ndp-option-check"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onNextMonth}
        disabled={!canGoNext}
        className={navBtnClass}
        aria-label="Next month"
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
            d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
};
