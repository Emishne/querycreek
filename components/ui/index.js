/**
 * UI Component Library Index
 * 
 * Centralized exports for all shadcn/ui components and custom wrappers
 */

// Core components
export { Button } from "./button"
export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent } from "./card"
export { Input } from "./input"
export { Label } from "./label"
export { Textarea } from "./textarea"
export { Badge } from "./badge"

// Form components
export { Select, SelectTrigger, SelectContent, SelectItem, SelectValue, SelectGroup, SelectLabel } from "./select"
export { Checkbox } from "./checkbox"
export { RadioGroup, RadioGroupItem } from "./radio-group"
export { Switch } from "./switch"

// Feedback components
export { Alert, AlertTitle, AlertDescription } from "./alert"
export { Toaster } from "./sonner"
export { toast } from "sonner"
export { 
  Dialog, 
  DialogTrigger, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter,
  DialogClose 
} from "./dialog"
export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
} from "./dropdown-menu"

// Display components
export { Skeleton } from "./skeleton"
export { Separator } from "./separator"
export { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter, SheetClose } from "./sheet"

// Custom wrappers
export { Container } from "./container"
export { Heading } from "./heading"
export { Avatar, AvatarImage, AvatarFallback } from "./avatar"

// Keep existing components for backward compatibility
export { default as LoadingSpinner } from "../../app/components/Common/LoadingSpinner"
export { default as EmptyState } from "../../app/components/Lists/EmptyState"
