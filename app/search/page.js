"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { queryApi } from "@/lib/api/frontend";

import { useAuth } from "../hooks/useAuth";
import NavBar from "../components/Navigation/NavBar";
import Footer from "../components/Footer";
import SearchFilters from "../components/Filters/SearchFilters";
import SortSelector from "../components/Filters/SortSelector";
import QueryCard from "../components/Cards/QueryCard";
import { Button, Container, Heading, LoadingSpinner, EmptyState } from "@/components/ui";
import logger from '@/lib/logger';
import { getStartDateISO, matchesFeedbackType } from '@/lib/constants';

const ITEMS_PER_PAGE = 25;

export default function SearchQueryLetters() {
  const { user, unreadCount } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const initializedRef = useRef(false);
  const isInitialLoad = useRef(true);
  
  // Initialize state from URL parameters
  const [agentName, setAgentName] = useState(searchParams.get("agent") || "");
  const [genre, setGenre] = useState(searchParams.get("genre") || "All Genres");
  const [responseType, setResponseType] = useState(searchParams.get("responseType") || "All Types");
  const [feedback, setFeedback] = useState(searchParams.get("feedback") || "All Types");
  const [timePeriod, setTimePeriod] = useState(searchParams.get("timePeriod") || "Last 6 months");
  const [results, setResults] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true); // Start with loading true
  const [sortBy, setSortBy] = useState(searchParams.get("sortBy") || "Recent");
  const [currentPage, setCurrentPage] = useState(1);
  
  // Track if filters changed to reset pagination
  const filtersRef = useRef({ agentName, genre, responseType, feedback, timePeriod });

  // Update URL with current filter state
  const updateUrlParams = useCallback(() => {
    const params = new URLSearchParams();
    if (agentName) params.set("agent", agentName);
    if (genre !== "All Genres") params.set("genre", genre);
    if (responseType !== "All Types") params.set("responseType", responseType);
    if (feedback !== "All Types") params.set("feedback", feedback);
    if (timePeriod !== "Last 6 months") params.set("timePeriod", timePeriod);
    if (sortBy !== "Recent") params.set("sortBy", sortBy);
    
    const queryString = params.toString();
    const newUrl = queryString ? `/search?${queryString}` : '/search';
    router.replace(newUrl, { scroll: false });
  }, [agentName, genre, responseType, feedback, timePeriod, sortBy, router]);

  // Fetch like counts helper
  const fetchLikeCounts = useCallback(async (queries) => {
    try {
      const queriesWithLikes = await Promise.all(
        queries.map(async (query) => {
          try {
            const { likeCount } = await queryApi.getLikeStatus(query.id);
            return { ...query, likeCount: likeCount || 0 };
          } catch (error) {
            logger.debug("Error fetching like count", { queryId: query.id });
            return { ...query, likeCount: 0 };
          }
        })
      );
      return queriesWithLikes;
    } catch (error) {
      logger.info("Error fetching like counts, using default:", error);
      return queries.map(query => ({ ...query, likeCount: 0 }));
    }
  }, []);

  // Search function wrapped in useCallback
  const performSearch = useCallback(async (page, filters) => {
    setLoading(true);
    isInitialLoad.current = false;

    try {
      const offset = (page - 1) * ITEMS_PER_PAGE;

      // Build query parameters
      const params = {
        sortBy: 'created_at',
        sortOrder: 'desc',
        limit: ITEMS_PER_PAGE,
        offset: offset
      };

      if (filters.agentName.trim() !== "") {
        params.agentName = filters.agentName.trim();
      }

      if (filters.responseType !== "All Types") {
        params.responseType = filters.responseType;
      }

      if (filters.genre !== "All Genres") {
        params.genre = filters.genre;
      }

      // Apply time period filter
      const startDateISO = getStartDateISO(filters.timePeriod);
      if (startDateISO) {
        params.startDate = startDateISO;
      }

      const { data, count } = await queryApi.list(params);

      logger.debug("Query search completed", { 
        dataLength: data?.length || 0, 
        totalCount: count,
        page: page
      });

      // Apply feedback filtering (client-side)
      let filteredResults = data || [];
      if (filters.feedback !== "All Types") {
        filteredResults = (data || []).filter(queryLetter => {
          return matchesFeedbackType(queryLetter.agent_feedback || '', filters.feedback);
        });
      }

      // Fetch like counts for each query
      const resultsWithLikes = await fetchLikeCounts(filteredResults);
      setResults(resultsWithLikes);
      setTotalCount(count ?? data?.length ?? 0);
    } catch (error) {
      logger.error("Search error:", error);
      setResults([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [fetchLikeCounts]);

  // Load results on initial mount
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    
    const filters = { agentName, genre, responseType, feedback, timePeriod };
    performSearch(1, filters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-search when filters change (after initial load)
  useEffect(() => {
    if (!initializedRef.current) return;
    
    // Check if any filter actually changed
    const prevFilters = filtersRef.current;
    const currentFilters = { agentName, genre, responseType, feedback, timePeriod };
    const filtersChanged = 
      prevFilters.agentName !== agentName ||
      prevFilters.genre !== genre ||
      prevFilters.responseType !== responseType ||
      prevFilters.feedback !== feedback ||
      prevFilters.timePeriod !== timePeriod;
    
    if (filtersChanged) {
      filtersRef.current = currentFilters;
      setCurrentPage(1);
      performSearch(1, currentFilters);
      updateUrlParams();
    }
  }, [agentName, genre, responseType, feedback, timePeriod, performSearch, updateUrlParams]);

  // Handle agent selection from dropdown
  function handleAgentSelect(agent) {
    setAgentName(agent.name);
  }

  // Handle page change
  const handlePageChange = useCallback((newPage) => {
    setCurrentPage(newPage);
    const filters = { agentName, genre, responseType, feedback, timePeriod };
    performSearch(newPage, filters);
    // Scroll to top of results
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [agentName, genre, responseType, feedback, timePeriod, performSearch]);

  function sortResults(resultsToSort, sortType) {
    const sortedResults = [...resultsToSort];
    
    switch (sortType) {
      case "Recent":
        return sortedResults.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      case "Oldest":
        return sortedResults.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      case "Most Comments":
        return sortedResults.sort((a, b) => (b.comment_count || 0) - (a.comment_count || 0));
      case "Most Likes":
        return sortedResults.sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0));
      default:
        return sortedResults;
    }
  }

  function handleSortChange(newSortBy) {
    setSortBy(newSortBy);
    const sortedResults = sortResults(results, newSortBy);
    setResults(sortedResults);
  }

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE) || 1;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <NavBar user={user} unreadCount={unreadCount} />
      
      <main className="flex-1">
        <Container className="py-8">
          {/* Page Title */}
          <div className="mb-8">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <Heading level={1} className="mb-0">
                Query Letter Library
              </Heading>
            {!loading && totalCount > 0 && (
              <span className="text-sm text-muted-foreground">
                {totalCount.toLocaleString()} {totalCount === 1 ? 'query letter' : 'query letters'}
              </span>
            )}
          </div>
          <p className="text-muted-foreground mt-2">
            Discover successful query letters and learn what works
          </p>
        </div>

        {/* Search Filters */}
        <SearchFilters
          agentName={agentName}
          onAgentNameChange={setAgentName}
          onAgentSelect={handleAgentSelect}
          genre={genre}
          onGenreChange={setGenre}
          responseType={responseType}
          onResponseTypeChange={setResponseType}
          feedback={feedback}
          onFeedbackChange={setFeedback}
          timePeriod={timePeriod}
          onTimePeriodChange={setTimePeriod}
          loading={loading}
        />

        {/* Results Section */}
        <div className="mb-6">
          <SortSelector
            sortBy={sortBy}
            onSortChange={handleSortChange}
            resultCount={results.length}
          />
        </div>

        {loading && (
          <LoadingSpinner
            className="py-12" 
            message="Loading query letters..." 
          />
        )}

        {!loading && !isInitialLoad.current && results.length === 0 && (
          <EmptyState
            icon="🔍"
            title="No results found"
            description="Try adjusting your search filters to find more query letters"
            showAction={false}
          />
        )}

        {!loading && results.length > 0 && (
          <div className="space-y-4">
            {results.map((query) => (
              <QueryCard
                key={query.id}
                query={{
                  ...query,
                  commentCount: query.comment_count || 0,
                  submit_anonymously: query.username === 'Anonymous'
                }}
              />
            ))}
          </div>
        )}

        {/* Pagination Info - Always show when there are results */}
        {!loading && results.length > 0 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            {totalPages > 1 && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {/* Show page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageChange(pageNum)}
                        className="w-10"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </>
            )}
            
            <span className={`text-sm text-muted-foreground ${totalPages > 1 ? 'ml-4' : ''}`}>
              Page {currentPage} of {totalPages} ({totalCount} {totalCount === 1 ? 'result' : 'results'})
            </span>
          </div>
        )}
        </Container>
      </main>
       
      <Footer />
    </div>
  );
}
