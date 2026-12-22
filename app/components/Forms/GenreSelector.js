'use client';

import { GENRES, getGenreColors, getSubgenres } from '@/lib/constants';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/**
 * GenreSelector Component
 * 
 * A reusable component for selecting a genre and its subgenre.
 * Uses dropdown selects for a cleaner, more compact UI.
 * 
 * @param {string} selectedGenre - Currently selected genre
 * @param {string} selectedSubgenre - Currently selected subgenre
 * @param {function} onGenreChange - Callback when genre changes (genre: string)
 * @param {function} onSubgenreChange - Callback when subgenre changes (subgenre: string)
 * @param {boolean} required - Whether genre selection is required
 */
export default function GenreSelector({ 
  selectedGenre = '', 
  selectedSubgenre = '', 
  onGenreChange, 
  onSubgenreChange,
  required = false 
}) {
  
  const handleGenreChange = (value) => {
    onGenreChange(value);
    // Clear subgenre when genre changes
    onSubgenreChange('');
  };

  const handleSubgenreChange = (value) => {
    onSubgenreChange(value);
  };

  const subgenresForSelected = getSubgenres(selectedGenre);
  const colorScheme = getGenreColors(selectedGenre);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>
          Genre {required && <span className="text-destructive">*</span>}
        </Label>
        <Select value={selectedGenre} onValueChange={handleGenreChange}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select a genre..." />
          </SelectTrigger>
          <SelectContent>
            {GENRES.map((genre) => (
              <SelectItem key={genre} value={genre}>
                {genre}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {/* Subgenre Selection (if applicable) */}
      {subgenresForSelected.length > 0 && (
        <div className="space-y-2">
          <Label className={colorScheme.text || ''}>
            {selectedGenre} Subgenre
          </Label>
          <Select value={selectedSubgenre} onValueChange={handleSubgenreChange}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a subgenre (optional)..." />
            </SelectTrigger>
            <SelectContent>
              {subgenresForSelected.map((subgenre) => (
                <SelectItem key={subgenre} value={subgenre}>
                  {subgenre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
