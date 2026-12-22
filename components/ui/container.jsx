import { cn } from "@/lib/utils"

/**
 * Container Component
 * 
 * Responsive container with consistent max-width and padding
 * 
 * @param {Object} props
 * @param {'sm'|'md'|'lg'|'xl'} props.size - Container size
 * @param {string} props.className - Additional CSS classes
 * @param {React.ReactNode} props.children - Child elements
 */
export function Container({ className, children, size = "xl", ...props }) {
  const sizes = {
    sm: "max-w-2xl",
    md: "max-w-4xl",
    lg: "max-w-6xl",
    xl: "max-w-7xl",
  }
  
  return (
    <div
      className={cn(
        "mx-auto px-4 sm:px-6 lg:px-8",
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
