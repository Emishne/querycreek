import { Badge as ShadcnBadge } from '@/components/ui';

/**
 * Badge Component Wrapper
 * 
 * A wrapper around shadcn/ui Badge to maintain backward compatibility
 * with existing code while providing consistent styling.
 * 
 * @deprecated Use Badge from '@/components/ui' directly in new code
 * 
 * @param {Object} props
 * @param {string} [props.variant='default'] - Badge variant
 * @param {React.ReactNode} props.children - Badge content
 * @param {string} [props.size='md'] - Badge size (maps to className)
 */
export default function Badge({ 
  variant = "default",
  children,
  size = "md"
}) {
  // Map old variant names to shadcn variants
  const variantMap = {
    success: "default",
    warning: "secondary",
    error: "destructive",
    info: "secondary",
    purple: "default",
    default: "outline"
  };

  // Map sizes to className additions
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-2 py-1",
    lg: "text-base px-3 py-1.5"
  };

  const mappedVariant = variantMap[variant] || variant;

  return (
    <ShadcnBadge 
      variant={mappedVariant}
      className={size !== 'md' ? sizeClasses[size] : undefined}
    >
      {children}
    </ShadcnBadge>
  );
}
