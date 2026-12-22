'use client';

import { useState, useEffect, useRef } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

/**
 * DatePicker Component
 * 
 * A reusable calendar-based date picker component.
 * Supports date selection with visual calendar interface.
 * 
 * @param {string} label - Label text for the input
 * @param {string} value - Current date value (YYYY-MM-DD format)
 * @param {function} onChange - Callback when date changes
 * @param {boolean} required - Whether the field is required
 * @param {boolean} disabled - Whether the field is disabled
 * @param {string} minDate - Minimum selectable date (YYYY-MM-DD)
 * @param {string} maxDate - Maximum selectable date (YYYY-MM-DD, defaults to today)
 * @param {string} placeholder - Placeholder text
 * @param {string} helpText - Help text displayed below input
 */
export default function DatePicker({
  label,
  value = '',
  onChange,
  required = false,
  disabled = false,
  minDate = '',
  maxDate = '',
  placeholder = 'Select a date',
  helpText = ''
}) {
  const [showCalendar, setShowCalendar] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const calendarRef = useRef(null);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Close calendar when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (calendarRef.current && !calendarRef.current.contains(event.target)) {
        setShowCalendar(false);
      }
    }

    if (showCalendar) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showCalendar]);

  const daysInMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth() + 1,
    0
  ).getDate();

  const firstDayOfMonth = new Date(
    currentMonth.getFullYear(),
    currentMonth.getMonth(),
    1
  ).getDay();

  function handleDateClick(day) {
    const selectedDate = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    const dateString = selectedDate.toISOString().split('T')[0];
    onChange(dateString);
    setShowCalendar(false);
  }

  function isDateDisabled(day) {
    const checkDate = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    checkDate.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check max date (default to today if not specified)
    const maxDateObj = maxDate ? new Date(maxDate) : today;
    maxDateObj.setHours(0, 0, 0, 0);

    if (checkDate > maxDateObj) {
      return true;
    }

    // Check min date
    if (minDate) {
      const minDateObj = new Date(minDate);
      minDateObj.setHours(0, 0, 0, 0);
      if (checkDate < minDateObj) {
        return true;
      }
    }

    return false;
  }

  function isToday(day) {
    const today = new Date();
    return (
      currentMonth.getFullYear() === today.getFullYear() &&
      currentMonth.getMonth() === today.getMonth() &&
      day === today.getDate()
    );
  }

  function isSelected(day) {
    if (!value) return false;
    const checkDate = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    const selectedDateObj = new Date(value);
    return checkDate.toDateString() === selectedDateObj.toDateString();
  }

  function goToPreviousMonth() {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1)
    );
  }

  function goToNextMonth() {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1)
    );
  }

  function toggleCalendar() {
    if (!disabled) {
      setShowCalendar(!showCalendar);
    }
  }

  return (
    <div className="mb-6" ref={calendarRef}>
      {label && (
        <Label className="block text-xl font-bold text-foreground mb-3">
          {label} {required && <span className="text-destructive">*</span>}
        </Label>
      )}
      <div className="relative">
        <Input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          required={required}
          placeholder={placeholder}
          min={minDate || undefined}
          max={maxDate || new Date().toISOString().split('T')[0]}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleCalendar}
          disabled={disabled}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0"
        >
          📅
        </Button>

        {showCalendar && (
          <div className="absolute z-50 bg-card border border-border rounded-lg shadow-lg p-4 mt-1 w-full max-w-sm">
            <div className="flex items-center justify-between mb-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={goToPreviousMonth}
              >
                ←
              </Button>
              <h3 className="font-semibold text-foreground">
                {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={goToNextMonth}
              >
                →
              </Button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div
                  key={day}
                  className="text-center text-sm font-medium text-muted-foreground p-2"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDayOfMonth }, (_, i) => (
                <div key={`empty-${i}`} className="p-2"></div>
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const dayDisabled = isDateDisabled(day);
                const todayClass = isToday(day) ? 'bg-primary/10 text-primary' : '';
                const selectedClass = isSelected(day)
                  ? 'bg-primary text-primary-foreground'
                  : '';
                const disabledClass = dayDisabled
                  ? 'text-muted-foreground/50 cursor-not-allowed'
                  : 'hover:bg-muted cursor-pointer';

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => !dayDisabled && handleDateClick(day)}
                    disabled={dayDisabled}
                    className={`p-2 text-sm rounded ${todayClass} ${selectedClass} ${disabledClass}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      {helpText && <p className="text-sm text-muted-foreground mt-1">{helpText}</p>}
    </div>
  );
}
