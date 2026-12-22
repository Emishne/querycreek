import Link from 'next/link';
import { Button } from '@/components/ui/button';

/**
 * EmptyState Component
 * 
 * A reusable component for displaying empty states with optional call-to-action.
 * Used across the application when lists or data are empty.
 * 
 * @param {Object} props
 * @param {string} [props.icon='📝'] - Emoji or icon to display
 * @param {string} props.title - Main heading text
 * @param {string} props.description - Descriptive text explaining the empty state
 * @param {string} [props.actionLabel] - Label for the action button
 * @param {string} [props.actionHref] - URL for the action button
 * @param {boolean} [props.showAction=true] - Whether to show the action button
 */
export default function EmptyState({ 
  icon = '📝',
  title,
  description,
  actionLabel,
  actionHref,
  showAction = true
}) {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
        <span className="text-muted-foreground text-2xl">{icon}</span>
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-muted-foreground mb-6">{description}</p>
      {showAction && actionHref && (
        <Button asChild>
          <Link href={actionHref}>
            {actionLabel || 'Get Started'}
          </Link>
        </Button>
      )}
    </div>
  );
}
