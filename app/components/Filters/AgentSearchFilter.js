'use client';

import { useState, useEffect, useRef } from 'react';
import useDebounce from '@/app/hooks/useDebounce';
import { agentApi } from '@/lib/api/frontend';
import { Input } from '@/components/ui/input';
import logger from '@/lib/logger';

/**
 * AgentSearchFilter Component
 * 
 * A dropdown autocomplete for selecting agents in the search/filter context.
 * Only allows selection from existing agents (no free text).
 */
export default function AgentSearchFilter({
  value = '',
  onChange,
  onAgentSelect,
  placeholder = "Select an agent...",
  disabled = false
}) {
  const [inputValue, setInputValue] = useState(value);
  const [filteredAgents, setFilteredAgents] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [agents, setAgents] = useState([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const justSelectedAgentRef = useRef(false);
  const containerRef = useRef(null);
  const listRef = useRef(null);
  
  const debouncedInput = useDebounce(inputValue, 300);

  // Sync input value with external value
  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    fetchAgents();
  }, []);

  useEffect(() => {
    if (debouncedInput !== inputValue) {
      return;
    }
    
    if (justSelectedAgentRef.current) {
      justSelectedAgentRef.current = false;
      return;
    }
    
    if (debouncedInput.trim() === "") {
      setFilteredAgents([]);
      setShowDropdown(false);
      setHighlightedIndex(-1);
      return;
    }

    const localResults = agents.filter(agent =>
      agent.name.toLowerCase().includes(debouncedInput.toLowerCase())
    ).slice(0, 8);

    if (localResults.length > 0) {
      setFilteredAgents(localResults);
      setShowDropdown(true);
      setHighlightedIndex(-1);
    } else if (debouncedInput.length >= 2) {
      searchAgentsInDatabase();
    } else {
      setFilteredAgents([]);
      setShowDropdown(false);
      setHighlightedIndex(-1);
    }
  }, [debouncedInput, agents, inputValue]);

  async function fetchAgents() {
    try {
      const data = await agentApi.list({ limit: 1000 });
      setAgents(data || []);
    } catch (error) {
      logger.error("Error fetching agents:", error);
    }
  }

  async function searchAgentsInDatabase() {
    try {
      const data = await agentApi.search(debouncedInput, 8);
      setFilteredAgents(data || []);
      setShowDropdown(true);
      setHighlightedIndex(-1);
    } catch (error) {
      logger.error("Error searching agents:", error);
    }
  }

  function handleAgentSelect(agent) {
    const selectedName = agent.name;
    setInputValue(selectedName);
    setShowDropdown(false);
    setFilteredAgents([]);
    setHighlightedIndex(-1);
    justSelectedAgentRef.current = true;
    
    // Call onChange first to update the parent state
    onChange(selectedName);
    
    // Then call onAgentSelect if provided
    if (onAgentSelect) {
      onAgentSelect(agent);
    }
  }

  function handleInputChange(e) {
    const newValue = e.target.value;
    setInputValue(newValue);
    
    // If clearing the input, also clear the selected value
    if (newValue.trim() === "") {
      onChange("");
    }
  }

  function handleClear() {
    setInputValue("");
    onChange("");
    setFilteredAgents([]);
    setShowDropdown(false);
    setHighlightedIndex(-1);
  }

  function handleKeyDown(e) {
    if (!showDropdown || filteredAgents.length === 0) {
      if (e.key === 'Escape') {
        setShowDropdown(false);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev < filteredAgents.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => 
          prev > 0 ? prev - 1 : filteredAgents.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredAgents.length) {
          handleAgentSelect(filteredAgents[highlightedIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setShowDropdown(false);
        setHighlightedIndex(-1);
        break;
    }
  }

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll('[role="option"]');
      if (items[highlightedIndex]) {
        items[highlightedIndex].scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowDropdown(false);
        setHighlightedIndex(-1);
      }
    }
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const listboxId = 'agent-filter-listbox';

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <Input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (inputValue.trim() && filteredAgents.length > 0) {
              setShowDropdown(true);
            }
          }}
          placeholder={placeholder}
          disabled={disabled}
          className="pr-16"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={highlightedIndex >= 0 ? `agent-option-${highlightedIndex}` : undefined}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {inputValue && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="text-muted-foreground hover:text-foreground p-1"
              aria-label="Clear agent selection"
            >
              ✕
            </button>
          )}
          <span className="text-muted-foreground">🔍</span>
        </div>
      </div>
      {showDropdown && filteredAgents.length > 0 && (
        <div 
          ref={listRef}
          id={listboxId}
          role="listbox"
          aria-label="Agent suggestions"
          className="absolute z-20 w-full mt-1 bg-card border border-border rounded-lg shadow-lg max-h-64 overflow-y-auto"
        >
          {filteredAgents.map((agent, index) => (
            <button
              key={`${agent.name}-${agent.agency}-${index}`}
              id={`agent-option-${index}`}
              type="button"
              role="option"
              aria-selected={highlightedIndex === index}
              onClick={() => handleAgentSelect(agent)}
              onMouseEnter={() => setHighlightedIndex(index)}
              className={`w-full px-4 py-2 text-left first:rounded-t-lg last:rounded-b-lg transition-colors ${
                highlightedIndex === index ? 'bg-muted' : 'hover:bg-muted'
              }`}
            >
              <div className="font-medium text-foreground">{agent.name}</div>
              <div className="text-sm text-muted-foreground">{agent.agency}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
