import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Label } from "@/components/ui";

/**
 * SortSelector Component
 * 
 * A reusable sort dropdown component for sorting results.
 * Uses shadcn/ui Select component for consistent styling.
 * 
 * @param {Object} props
 * @param {string} props.sortBy - Current sort value
 * @param {Function} props.onSortChange - Handler for sort changes
 * @param {number} [props.resultCount] - Optional count to display
 */
export default function SortSelector({ sortBy, onSortChange, resultCount }) {
  return (
    <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
      <div>
        <h2 className="text-lg font-semibold">
          Recent Query Letters
        </h2>
        {resultCount !== undefined && (
          <p className="text-sm text-muted-foreground">
            Showing {resultCount} result{resultCount !== 1 ? 's' : ''} • Sorted by {sortBy.toLowerCase()}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor="sort-by" className="text-sm text-muted-foreground">
          Sort by:
        </Label>
        <Select value={sortBy} onValueChange={onSortChange}>
          <SelectTrigger id="sort-by" className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Recent">Recent</SelectItem>
            <SelectItem value="Oldest">Oldest</SelectItem>
            <SelectItem value="Most Comments">Most Comments</SelectItem>
            <SelectItem value="Most Likes">Most Likes</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
