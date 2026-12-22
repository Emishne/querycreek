'use client';

import { Input, Label, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Checkbox, RadioGroup, RadioGroupItem } from '@/components/ui';
import { cn } from '@/lib/utils';

/**
 * FormField Component
 * 
 * A reusable form field wrapper component that provides consistent styling
 * and structure for text inputs, textareas, and select elements.
 * Now uses shadcn/ui components for consistent design system.
 * 
 * @param {string} label - Label text for the input
 * @param {string} type - Input type (text, email, textarea, select, etc.)
 * @param {string} value - Current field value
 * @param {function} onChange - Callback when value changes
 * @param {boolean} required - Whether the field is required
 * @param {boolean} disabled - Whether the field is disabled
 * @param {string} placeholder - Placeholder text
 * @param {string} helpText - Help text displayed below input
 * @param {array} options - Options for select elements [{value, label}]
 * @param {number} rows - Number of rows for textarea
 * @param {string} icon - Optional icon to display (emoji or text)
 * @param {string} className - Additional CSS classes
 * @param {string} id - ID for the input element
 */
export default function FormField({
  label,
  type = 'text',
  value = '',
  onChange,
  required = false,
  disabled = false,
  placeholder = '',
  helpText = '',
  options = [],
  rows = 4,
  icon = '',
  className = '',
  id
}) {
  // Generate ID if not provided
  const fieldId = id || label?.toLowerCase().replace(/\s+/g, '-') || `field-${Math.random().toString(36).substr(2, 9)}`;

  const renderInput = () => {
    switch (type) {
      case 'textarea':
        return (
          <Textarea
            id={fieldId}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            disabled={disabled}
            rows={rows}
            className={className}
          />
        );

      case 'select':
        return (
          <Select
            value={value}
            onValueChange={(newValue) => {
              // Create synthetic event to match existing onChange signature
              onChange({ target: { value: newValue } });
            }}
            disabled={disabled}
          >
            <SelectTrigger id={fieldId} className={className}>
              <SelectValue placeholder={placeholder || 'Select an option'} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'checkbox':
        return (
          <div className="flex items-start space-x-3">
            <Checkbox
              id={fieldId}
              checked={value}
              onCheckedChange={(checked) => {
                // Create synthetic event
                onChange({ target: { checked } });
              }}
              disabled={disabled}
            />
            {label && (
              <div className="flex-1 space-y-1">
                <Label 
                  htmlFor={fieldId}
                  className="cursor-pointer font-medium"
                >
                  {label}
                  {required && <span className="text-destructive ml-1">*</span>}
                </Label>
                {helpText && (
                  <p className="text-sm text-muted-foreground">{helpText}</p>
                )}
              </div>
            )}
          </div>
        );

      case 'radio':
        return (
          <RadioGroup
            value={value}
            onValueChange={(newValue) => {
              onChange({ target: { value: newValue } });
            }}
            disabled={disabled}
          >
            {options.map((option) => (
              <div key={option.value} className="flex items-center space-x-3">
                <RadioGroupItem value={option.value} id={`${fieldId}-${option.value}`} />
                <Label 
                  htmlFor={`${fieldId}-${option.value}`}
                  className="cursor-pointer font-normal"
                >
                  {option.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        );

      default:
        return (
          <div className="relative">
            <Input
              id={fieldId}
              type={type}
              value={value}
              onChange={onChange}
              placeholder={placeholder}
              required={required}
              disabled={disabled}
              className={className}
            />
            {icon && (
              <div className="absolute right-3 top-3 text-muted-foreground pointer-events-none">
                {icon}
              </div>
            )}
          </div>
        );
    }
  };

  // Don't render label wrapper for checkbox (it handles its own label)
  if (type === 'checkbox') {
    return <div className="mb-6">{renderInput()}</div>;
  }

  return (
    <div className="space-y-2 mb-6">
      {label && (
        <Label htmlFor={fieldId} className="text-base font-semibold">
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </Label>
      )}
      {renderInput()}
      {helpText && type !== 'checkbox' && (
        <p className="text-sm text-muted-foreground">{helpText}</p>
      )}
    </div>
  );
}
