import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Avatar, AvatarFallback } from '@/components/ui';
import { formatRelativeTime } from '@/lib/utils';
import { cn } from '@/lib/utils';

/**
 * AgentCard Component
 * 
 * A card for displaying agent information in watchlist.
 * 
 * @param {Object} props
 * @param {string} props.agentName - Agent's name
 * @param {string} [props.agency] - Agency name (optional)
 * @param {boolean} [props.hasUnread=false] - Whether agent has unread updates
 * @param {number} [props.queryCount] - Total queries for this agent
 * @param {number} [props.myQueryCount] - User's queries for this agent
 * @param {string} [props.lastActivity] - Date of last activity
 * @param {boolean} [props.compact=false] - Whether to use compact styling for widgets
 */
export default function AgentCard({ 
  agentName,
  agency,
  hasUnread = false,
  queryCount,
  myQueryCount,
  lastActivity,
  compact = false
}) {
  // Compact variant for dashboard widgets
  if (compact) {
    return (
      <Link href={`/agent/${encodeURIComponent(agentName)}`} className="block">
        <div 
          className={cn(
            "flex items-center gap-3 p-2 rounded-lg transition-all hover:bg-accent/50",
            hasUnread && "bg-primary/5"
          )}
        >
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
              {agentName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <span className="flex-1 font-medium text-sm truncate">
            {agentName}
          </span>
          
          {hasUnread && (
            <span className="w-2 h-2 bg-primary rounded-full flex-shrink-0" aria-label="Has unread updates" />
          )}
        </div>
      </Link>
    );
  }

  // Build the info text
  const infoParts = [];
  if (agency) infoParts.push(agency);
  if (queryCount !== undefined && queryCount > 0) {
    infoParts.push(`${queryCount} ${queryCount === 1 ? 'query' : 'queries'}`);
  }
  if (myQueryCount !== undefined && myQueryCount > 0) {
    infoParts.push(`${myQueryCount} by you`);
  }
  if (lastActivity) {
    infoParts.push(`Last activity ${formatRelativeTime(lastActivity)}`);
  }

  // Full variant for watchlist page - horizontal layout
  return (
    <Link href={`/agent/${encodeURIComponent(agentName)}`}>
      <Card className={cn("py-0", hasUnread && "border-l-4 border-l-primary")}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <Avatar className="h-10 w-10 flex-shrink-0">
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {agentName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold truncate">
                  {agentName}
                </h3>
                {hasUnread && (
                  <Badge variant="default" className="text-xs">New</Badge>
                )}
              </div>
              {infoParts.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {infoParts.join(' • ')}
                </p>
              )}
            </div>

            {/* Arrow */}
            <ArrowRight className="h-5 w-5 text-muted-foreground flex-shrink-0" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
