'use client';

import { useState, useEffect, useRef } from 'react';
import useDebounce from '@/app/hooks/useDebounce';
import { agentApi } from '@/lib/api/frontend';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import logger from '@/lib/logger';

/**
 * AgentSearch Component
 * 
 * A reusable autocomplete search component for literary agents.
 * Searches the agents database and provides dropdown suggestions.
 */
export default function AgentSearch({
  agentName = '',
  agency = '',
  onAgentNameChange,
  onAgencyChange,
  onAgentSelect,
  required = false,
  placeholder = "Start typing agent name... e.g., Kristin Nelson, Jessica Alvarez, etc."
}) {
  const [filteredAgents, setFilteredAgents] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [agents, setAgents] = useState([]);
  const justSelectedAgentRef = useRef(false);
  
  const debouncedAgentName = useDebounce(agentName, 300);

  useEffect(() => {
    fetchAgents();
  }, []);

  useEffect(() => {
    if (debouncedAgentName !== agentName) {
      return;
    }
    
    if (justSelectedAgentRef.current) {
      justSelectedAgentRef.current = false;
      return;
    }
    
    if (debouncedAgentName.trim() === "") {
      setFilteredAgents([]);
      setShowDropdown(false);
      return;
    }

    const localResults = agents.filter(agent =>
      agent.name.toLowerCase().includes(debouncedAgentName.toLowerCase())
    ).slice(0, 5);

    if (localResults.length > 0) {
      setFilteredAgents(localResults);
      setShowDropdown(true);
    } else if (debouncedAgentName.length >= 2) {
      searchAgentsInDatabase();
    } else {
      setFilteredAgents([]);
      setShowDropdown(false);
    }
  }, [debouncedAgentName, agents, agentName]);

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
      const data = await agentApi.search(debouncedAgentName, 5);
      setFilteredAgents(data || []);
      setShowDropdown(true);
    } catch (error) {
      logger.error("Error searching agents:", error);
    }
  }

  function handleAgentSelect(agent) {
    logger.debug('Agent selected from dropdown');
    onAgentNameChange(agent.name);
    onAgencyChange(agent.agency);
    setShowDropdown(false);
    setFilteredAgents([]);
    justSelectedAgentRef.current = true;
    
    if (onAgentSelect) {
      onAgentSelect(agent);
    }
  }

  function handleInputChange(e) {
    onAgentNameChange(e.target.value);
    if (e.target.value.trim() === "") {
      onAgencyChange("");
    }
  }

  return (
    <div className="space-y-2">
      <Label className="text-base font-semibold">
        Which agent did you query? {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="relative">
        <div className="relative">
          <Input
            type="text"
            value={agentName}
            onChange={handleInputChange}
            placeholder={placeholder}
            required={required}
            className="pr-10"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
            🔍
          </div>
        </div>
        {showDropdown && filteredAgents.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-lg shadow-lg">
            {filteredAgents.map((agent, index) => (
              <button
                key={`${agent.name}-${agent.agency}-${index}`}
                type="button"
                onClick={() => handleAgentSelect(agent)}
                className="w-full px-4 py-2 text-left hover:bg-muted first:rounded-t-lg last:rounded-b-lg transition-colors"
              >
                <div className="font-medium text-foreground">{agent.name}</div>
                <div className="text-sm text-muted-foreground">{agent.agency}</div>
              </button>
            ))}
          </div>
        )}
      </div>
      {agency && (
        <p className="text-sm text-muted-foreground">
          📍 <span className="font-medium text-foreground">{agency}</span>
        </p>
      )}
    </div>
  );
}
