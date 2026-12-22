import { Card, CardContent } from '@/components/ui';
import { cn } from '@/lib/utils';

/**
 * StatsCard Component
 * 
 * A reusable card component for displaying statistics with an icon.
 * Used across dashboard, search results, and profile pages.
 * 
 * @param {Object} props
 * @param {string} props.label - The label describing the statistic
 * @param {string|number} props.value - The main statistic value to display
 * @param {string} props.icon - Emoji or icon to display
 * @param {string} [props.iconBgColor='bg-primary/10'] - Background color for icon container
 * @param {string} [props.iconColor='text-primary'] - Color for the icon
 * @param {string} [props.subtitle] - Optional subtitle text below the value
 */
export default function StatsCard({ 
  label, 
  value, 
  icon, 
  iconBgColor = 'bg-primary/10',
  iconColor = 'text-primary',
  subtitle 
}) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <div className={cn(
            "flex h-12 w-12 items-center justify-center rounded-lg",
            iconBgColor
          )}>
            <span className={cn("text-xl", iconColor)}>{icon}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
