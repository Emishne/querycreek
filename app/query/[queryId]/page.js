"use client";
import { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Heart, MessageCircle, ChevronDown, ChevronUp } from "lucide-react";
import { queryApi, agentApi, userApi } from "@/lib/api/frontend";
import { Button, Card, CardContent, Container, Textarea } from "@/components/ui";
import { toast } from "sonner";
import { useAuth } from "../../hooks/useAuth";
import NavBar from "../../components/Navigation/NavBar";
import LoadingSpinner from "../../components/Common/LoadingSpinner";
import Footer from "../../components/Footer";
import logger from '@/lib/logger';
import { getResponseTypeColor, formatDate } from '@/lib/utils';

export default function QueryLetterDetail() {
  const { user, unreadCount } = useAuth();
  const params = useParams();
  const router = useRouter();
  const queryId = params.queryId;
  
  const [queryLetter, setQueryLetter] = useState(null);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState([]);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [commentLikes, setCommentLikes] = useState({});
  const [commentLikeLoading, setCommentLikeLoading] = useState({});
  const [followStatus, setFollowStatus] = useState('none');
  const [followLoading, setFollowLoading] = useState(false);
  const [showCommentForm, setShowCommentForm] = useState(false);

  // Calculate response time in days
  const responseTimeDays = useMemo(() => {
    if (!queryLetter?.date_queried || !queryLetter?.date_responded) return null;
    const queried = new Date(queryLetter.date_queried);
    const responded = new Date(queryLetter.date_responded);
    const diffTime = Math.abs(responded - queried);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }, [queryLetter?.date_queried, queryLetter?.date_responded]);

  // Get response type styling
  const getResponseTypeStyle = (responseType) => {
    const type = responseType?.toLowerCase() || '';
    if (type.includes('full')) {
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    } else if (type.includes('partial')) {
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
    } else if (type.includes('reject') || type.includes('no response')) {
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
    }
    return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
  };

  useEffect(() => {
    fetchQueryLetter();
    fetchComments();
    fetchLikeData();
  }, [queryId]);

  useEffect(() => {
    if (user && queryLetter?.agent_name) {
      fetchFollowStatus(user.id, queryLetter.agent_name);
    }
  }, [user, queryLetter]);

  async function fetchFollowStatus(userId, agentName) {
    try {
      const profile = await agentApi.getProfile(agentName);
      const isFollowing = profile?.isFollowing || false;
      setFollowStatus(isFollowing ? 'track' : 'none');
    } catch (error) {
      logger.error("Error fetching follow status:", error);
      setFollowStatus('none');
    }
  }

  async function handleFollowChange(newFollowType) {
    if (!user || !queryLetter?.agent_name) return;
    
    setFollowLoading(true);
    try {
      if (newFollowType === 'none') {
        await agentApi.unfollow(queryLetter.agent_name);
        setFollowStatus('none');
      } else {
        await agentApi.follow(queryLetter.agent_name);
        setFollowStatus('track');
      }
    } catch (error) {
      logger.error("Error handling follow change:", error);
      toast.error("Failed to update follow status", {
        description: error.message || "Please try again."
      });
    } finally {
      setFollowLoading(false);
    }
  }

  async function fetchQueryLetter() {
    try {
      setLoading(true);
      const queryData = await queryApi.getById(queryId);
      setQueryLetter(queryData);

      if (queryData.submit_anonymously) {
        setUsername('Anonymous User');
      } else {
        setUsername(queryData.username || 'Unknown User');
      }
    } catch (error) {
      logger.error("Error:", error);
      setError("Failed to load query letter");
    } finally {
      setLoading(false);
    }
  }

  async function fetchComments() {
    try {
      const data = await queryApi.getComments(queryId);
      setComments(data || []);
      if (data && data.length > 0) {
        fetchCommentLikes(data.map(comment => comment.id));
      }
    } catch (error) {
      logger.error("Error fetching comments:", error);
    }
  }

  async function fetchCommentLikes(commentIds) {
    try {
      const likesData = {};
      await Promise.all(commentIds.map(async (commentId) => {
        try {
          const { likeCount, isLiked } = await queryApi.getCommentLikeStatus(queryId, commentId);
          likesData[commentId] = { count: likeCount, userLiked: isLiked };
        } catch (error) {
          likesData[commentId] = { count: 0, userLiked: false };
        }
      }));
      setCommentLikes(likesData);
    } catch (error) {
      logger.info("Error fetching comment likes:", error);
    }
  }

  async function fetchLikeData() {
    try {
      const { likeCount: count, isLiked: liked } = await queryApi.getLikeStatus(queryId);
      setLikeCount(count);
      setIsLiked(liked);
    } catch (error) {
      setLikeCount(0);
      setIsLiked(false);
    }
  }

  async function handleLike() {
    if (!user) {
      setError("You must be logged in to like queries");
      return;
    }
    if (likeLoading) return; // Prevent double-clicks
    
    const previousIsLiked = isLiked;
    const previousLikeCount = likeCount;
    
    setLikeLoading(true);
    // Optimistic update
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? Math.max(0, prev - 1) : prev + 1);
    
    try {
      await queryApi.toggleLike(queryId);
    } catch (error) {
      // Revert optimistic update on error
      setIsLiked(previousIsLiked);
      setLikeCount(previousLikeCount);
      logger.error("Error handling like:", error);
      setError("Failed to update like. Please try again.");
    } finally {
      setLikeLoading(false);
    }
  }

  async function handleCommentLike(commentId) {
    if (!user) {
      setError("You must be logged in to like comments");
      return;
    }
    if (commentLikeLoading[commentId]) return; // Prevent double-clicks
    
    const currentLikeData = commentLikes[commentId] || { count: 0, userLiked: false };
    const previousState = { ...currentLikeData };
    
    setCommentLikeLoading(prev => ({ ...prev, [commentId]: true }));
    // Optimistic update - use consistent state from prev to avoid race conditions
    setCommentLikes(prev => {
      const prevData = prev[commentId] || currentLikeData;
      const prevCount = prevData.count || 0;
      const wasLiked = prevData.userLiked;

      return {
        ...prev,
        [commentId]: {
          count: wasLiked ? Math.max(0, prevCount - 1) : prevCount + 1,
          userLiked: !wasLiked
        }
      };
    });
    
    try {
      await queryApi.toggleCommentLike(queryId, commentId);
    } catch (error) {
      // Revert optimistic update on error
      setCommentLikes(prev => ({
        ...prev,
        [commentId]: previousState
      }));
      logger.error("Error handling comment like:", error);
      setError("Failed to update comment like. Please try again.");
    } finally {
      setCommentLikeLoading(prev => ({ ...prev, [commentId]: false }));
    }
  }

  async function handleSubmitComment(e) {
    e.preventDefault();
    if (!comment.trim()) return;

    setSubmittingComment(true);
    try {
      if (!user) {
        setError("You must be logged in to leave a comment");
        return;
      }
      await queryApi.addComment(queryId, comment.trim());
      setComment("");
      await fetchComments();
    } catch (error) {
      logger.error("Error:", error);
      setError(error.message || "Failed to submit comment");
    } finally {
      setSubmittingComment(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !queryLetter) {
    return (
      <div className="min-h-screen bg-background">
        <NavBar user={user} unreadCount={unreadCount} />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-4">
              {error || "Query letter not found"}
            </h1>
            <Button asChild>
              <Link href="/search">Back to Search</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <Container size="md" className="py-8">
        {/* Back Button */}
        <Button
          variant="ghost"
          size="sm"
          className="mb-6"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {/* Header Card - Agent as Hero */}
        <Card className="mb-6">
          <CardContent className="p-6">
            {/* Agent Name + Follow Button */}
            <div className="flex items-start justify-between mb-2">
              <div>
                <Link 
                  href={`/agent/${encodeURIComponent(queryLetter.agent_name)}`}
                  className="text-2xl font-bold text-foreground hover:text-primary transition-colors"
                >
                  {queryLetter.agent_name}
                </Link>
                <p className="text-muted-foreground">
                  {queryLetter.agency && `${queryLetter.agency} • `}{queryLetter.genre}
                </p>
              </div>
              {user && (
                <Button
                  onClick={() => handleFollowChange(followStatus === 'none' ? 'track' : 'none')}
                  disabled={followLoading}
                  variant={followStatus === 'none' ? 'outline' : 'default'}
                  size="sm"
                >
                  {followLoading ? '...' : (followStatus === 'none' ? 'Follow' : 'Following')}
                </Button>
              )}
            </div>

            {/* Timeline Pills */}
            <div className="flex flex-wrap items-center gap-2 mt-4 mb-4">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md">
                <span className="text-xs text-muted-foreground">Queried</span>
                <span className="text-sm font-medium">{formatDate(queryLetter.date_queried)}</span>
              </div>
              
              <span className="text-muted-foreground">→</span>
              
              <div className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md">
                <span className="text-xs text-muted-foreground">Response</span>
                <span className="text-sm font-medium">
                  {queryLetter.date_responded ? formatDate(queryLetter.date_responded) : 'Pending'}
                </span>
              </div>

              {queryLetter.response_type && (
                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md font-medium text-sm ${getResponseTypeStyle(queryLetter.response_type)}`}>
                  {queryLetter.response_type}
                  {responseTimeDays !== null && (
                    <span className="text-xs opacity-75">• {responseTimeDays} days</span>
                  )}
                </div>
              )}
            </div>

            {/* Footer: Shared by + Like */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <span className="text-sm text-muted-foreground">
                Shared by {username}
              </span>
              {user && (
                <button
                  onClick={handleLike}
                  disabled={likeLoading}
                  className={`flex items-center gap-1.5 text-sm transition-colors ${
                    isLiked 
                      ? 'text-red-500' 
                      : 'text-muted-foreground hover:text-red-500'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                  {likeCount > 0 && <span>{likeCount}</span>}
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Query Letter Text */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Query Letter</h2>
            <p className="text-foreground leading-relaxed whitespace-pre-wrap">
              {queryLetter.query_letter_text}
            </p>
          </CardContent>
        </Card>

        {/* Agent Response */}
        {queryLetter.agent_feedback && (
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <MessageCircle className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold text-foreground">Agent Response</h2>
              </div>
              <div className="border-l-4 border-primary/30 pl-4">
                <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {queryLetter.agent_feedback}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Discussion Section */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">
                Discussion {comments.length > 0 && `(${comments.length})`}
              </h2>
              {user && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCommentForm(!showCommentForm)}
                >
                    {showCommentForm ? (
                      <>
                        <ChevronUp className="h-4 w-4 mr-1" />
                        Hide
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4 mr-1" />
                        Add Comment
                      </>
                    )}
                  </Button>
                )}
              </div>

              {/* Collapsible Comment Form */}
              {user && showCommentForm && (
                <form onSubmit={handleSubmitComment} className="mb-6 pb-6 border-b border-border">
                  <Textarea
                    id="comment"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                    placeholder="Share your thoughts..."
                    className="mb-3"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={submittingComment || !comment.trim()}
                  >
                    {submittingComment ? "Posting..." : "Post"}
                  </Button>
                </form>
              )}

              {!user && (
                <div className="mb-6 p-4 bg-muted rounded-lg text-center">
                  <p className="text-muted-foreground mb-2">Want to join the discussion?</p>
                  <Button asChild size="sm">
                    <Link href="/login">Log in</Link>
                  </Button>
                </div>
              )}

              {/* Comments List */}
              <div className="space-y-4">
                {comments.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    No comments yet. Be the first to share your thoughts!
                  </p>
                ) : (
                  comments.map((commentItem) => {
                    const likeData = commentLikes[commentItem.id] || { count: 0, userLiked: false };
                    return (
                      <div key={commentItem.id} className="flex items-start gap-3">
                        <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                          <span className="text-primary font-semibold text-xs">
                            {commentItem.users?.username?.substring(0, 2).toUpperCase() || "U"}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <Link 
                              href={`/messages/compose?to=${commentItem.users?.username || 'unknown'}`}
                              className="font-medium text-sm text-primary hover:underline"
                            >
                              {commentItem.users?.username || "Unknown"}
                            </Link>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(commentItem.created_at)}
                            </span>
                          </div>
                          <p className="text-foreground text-sm mb-2">
                            {commentItem.comment_text}
                          </p>
                          <button
                            onClick={() => handleCommentLike(commentItem.id)}
                            disabled={!user || commentLikeLoading[commentItem.id]}
                            className={`flex items-center gap-1 text-xs transition-colors ${
                              likeData.userLiked 
                                ? 'text-red-500' 
                                : 'text-muted-foreground hover:text-red-500'
                            }`}
                          >
                            <Heart className={`h-3 w-3 ${likeData.userLiked ? 'fill-current' : ''}`} />
                            {likeData.count > 0 && <span>{likeData.count}</span>}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </Container>
      </main>
      
      <Footer />
    </div>
  );
}
