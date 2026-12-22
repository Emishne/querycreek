import { Skeleton } from '@/components/ui';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * LoadingSpinner Component
 * 
 * A reusable loading spinner component for indicating loading states.
 * Can be used inline or as a full-screen loader.
 * 
 * @param {Object} props
 * @param {string} [props.size='md'] - Size of the spinner (sm, md, lg)
 * @param {string} [props.message] - Optional loading message
 * @param {boolean} [props.fullScreen=false] - Whether to display as full-screen
 * @param {string} [props.className=''] - Additional CSS classes
 */
export default function LoadingSpinner({ 
  size = "md", 
  message,
  fullScreen = false,
  className = ""
}) {
  const sizeClasses = {
    sm: "h-6 w-6",
    md: "h-12 w-12",
    lg: "h-16 w-16"
  };

  const spinnerContent = (
    <>
      <Loader2 className={cn("animate-spin text-primary", sizeClasses[size])} />
      {message && (
        <p className="mt-4 text-sm text-muted-foreground">{message}</p>
      )}
    </>
  );

  // Full-screen loading state (for ProtectedRoute, etc.)
  if (fullScreen) {
    return (
      <div className={cn(
        "flex flex-col items-center justify-center min-h-screen bg-background",
        className
      )}>
        {spinnerContent}
      </div>
    );
  }

  // Inline spinner - parent controls layout
  return (
    <div className={cn("flex flex-col items-center justify-center", className)}>
      {spinnerContent}
    </div>
  );
}

/**
 * LoadingSkeleton Component
 * 
 * A skeleton loading state for content placeholders.
 * Use this for card/list loading states instead of spinner.
 * 
 * @param {Object} props
 * @param {number} [props.count=1] - Number of skeleton items
 * @param {string} [props.className=''] - Additional CSS classes
 */
export function LoadingSkeleton({ count = 1, className = "" }) {
  return (
    <div className={cn("space-y-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}
