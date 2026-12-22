'use client';

import { Search } from "lucide-react";
import { Card, CardContent, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import { RESPONSE_TYPES, FEEDBACK_OPTIONS, GENRES_WITH_ALL, TIME_PERIODS } from '@/lib/constants';
import AgentSearchFilter from './AgentSearchFilter';

/**
 * SearchFilters Component
 * 
 * A reusable search filter form for query letter searching.
 * Uses shadcn/ui components for consistent styling.
 * Filters auto-trigger search on change.
 */
export default function SearchFilters({
  agentName,
  onAgentNameChange,
  onAgentSelect,
  genre,
  onGenreChange,
  responseType,
  onResponseTypeChange,
  feedback,
  onFeedbackChange,
  timePeriod,
  onTimePeriodChange,
  loading = false
}) {
  return (
    <Card className="mb-8 p-6">
      <div>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Search className="h-5 w-5" />
          Find Query Letters
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          <div className="space-y-2">
            <Label htmlFor="agent-filter">Agent Name</Label>
            <AgentSearchFilter
              value={agentName}
              onChange={onAgentNameChange}
              onAgentSelect={onAgentSelect}
              placeholder="Select an agent..."
              disabled={loading}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="genre">Genre</Label>
            <Select value={genre} onValueChange={onGenreChange} disabled={loading}>
              <SelectTrigger id="genre" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {GENRES_WITH_ALL.map((g) => (
                  <SelectItem key={g} value={g}>{g}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="response-type">Response Type</Label>
            <Select value={responseType} onValueChange={onResponseTypeChange} disabled={loading}>
              <SelectTrigger id="response-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RESPONSE_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="feedback">Feedback</Label>
            <Select value={feedback} onValueChange={onFeedbackChange} disabled={loading}>
              <SelectTrigger id="feedback" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FEEDBACK_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>{option}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="time-period">Time Period</Label>
            <Select value={timePeriod} onValueChange={onTimePeriodChange} disabled={loading}>
              <SelectTrigger id="time-period" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIME_PERIODS.map((period) => (
                  <SelectItem key={period} value={period}>{period}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </Card>
  );
}
