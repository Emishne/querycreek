import { cn } from "@/lib/utils"

/**
 * Heading Component
 * 
 * Semantic heading component with consistent typography
 * 
 * @param {Object} props
 * @param {1|2|3|4|5|6} props.level - Heading level (h1-h6)
 * @param {string} props.className - Additional CSS classes
 * @param {React.ReactNode} props.children - Heading text
 */
export function Heading({ level = 1, className, children, ...props }) {
  const Tag = `h${level}`
  
  const styles = {
    1: "text-4xl font-bold tracking-tight",
    2: "text-3xl font-bold tracking-tight",
    3: "text-2xl font-semibold tracking-tight",
    4: "text-xl font-semibold tracking-tight",
    5: "text-lg font-semibold tracking-tight",
    6: "text-base font-semibold tracking-tight",
  }
  
  return (
    <Tag className={cn(styles[level], className)} {...props}>
      {children}
    </Tag>
  )
}
