import { useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, MessageCircle, Heart, ArrowRight, Trash2, AlertTriangle } from 'lucide-react';
import { 
  Card, 
  CardContent, 
  Badge, 
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Alert,
  AlertDescription
} from '@/components/ui';
import { formatDate, getTimeAgo, calculateDaysBetween } from '@/lib/utils';

/**
 * QueryCard Component
 * 
 * A card for displaying query letter information.
 * Used in search results and my shares.
 */
export default function QueryCard({ query, showMetadata = true, showDelete = false, onDelete }) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const responseTypeVariant = getResponseTypeVariant(query.response_type);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDelete(query.id);
      // Don't update state after success - component will unmount
    } catch {
      // Only reset state on error since component stays mounted
      setIsDeleting(false);
    }
  };
  
  return (
    <>
      <Card className="py-0">
        <CardContent className="p-4">
          {/* Header: Agent + Badge + View Link */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2 mb-1">
                <Link 
                  href={`/agent/${encodeURIComponent(query.agent_name)}`}
                  className="font-semibold hover:text-primary transition-colors"
                >
                  {query.agent_name}
                </Link>
                <Badge variant={responseTypeVariant} className="text-xs">
                  {query.response_type || 'Unknown'}
                </Badge>
                {query.submit_anonymously && (
                  <Badge variant="outline" className="text-xs">Anonymous</Badge>
                )}
              </div>
              <p className="text-muted-foreground text-sm">
                {query.agency && `${query.agency} • `}{query.genre} • {getTimeAgo(query.created_at)}
                {!query.submit_anonymously && query.username && (
                  <>
                    {' • '}
                    <Link 
                      href={`/messages/compose?to=${query.username}`}
                      className="text-primary hover:underline"
                    >
                      @{query.username}
                    </Link>
                  </>
                )}
              </p>
            </div>
          <div className="flex items-center gap-2">
              <Link 
                href={`/query/${query.id}`}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                View
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Metadata Row - Compact */}
          {showMetadata && (
            <div className="flex flex-wrap items-center justify-between gap-4 mt-3 pt-3 border-t border-border text-sm text-muted-foreground">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  {formatDate(query.date_queried)}
                </span>

                {query.date_responded && (
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    {calculateDaysBetween(query.date_queried, query.date_responded)} days
                  </span>
                )}

                {query.commentCount !== undefined && query.commentCount > 0 && (
                  <span className="flex items-center gap-1.5">
                    <MessageCircle className="h-4 w-4" />
                    {query.commentCount}
                  </span>
                )}

                {query.likeCount !== undefined && query.likeCount > 0 && (
                  <span className="flex items-center gap-1.5">
                    <Heart className="h-4 w-4" />
                    {query.likeCount}
                  </span>
                )}
              </div>

              {showDelete && onDelete && (
                <button
                  type="button"
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete Share</DialogTitle>
            <DialogDescription>
              This action cannot be undone. This will permanently delete your shared query letter.
            </DialogDescription>
          </DialogHeader>

          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <p className="font-medium mb-2">Warning: This action cannot be undone!</p>
              <p className="text-sm mb-2">Deleting this share will permanently remove:</p>
              <ul className="text-sm list-disc list-inside space-y-1">
                <li>Your query letter for <strong>{query.agent_name}</strong></li>
                <li>All comments on this share</li>
                <li>All likes on this share</li>
              </ul>
            </AlertDescription>
          </Alert>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Share'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Maps response type to badge variant
 */
function getResponseTypeVariant(responseType) {
  const type = responseType?.toLowerCase();
  if (type?.includes('full')) return 'default';
  if (type?.includes('partial')) return 'secondary';
  if (type?.includes('rejection')) return 'destructive';
  if (type?.includes('offer') || type?.includes('signed')) return 'default';
  return 'outline';
}
