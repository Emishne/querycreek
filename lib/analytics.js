// lib/analytics.js

// Google Analytics 4 integration
export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_ID;

// Track page views
export const pageview = (url) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('config', GA_TRACKING_ID, {
      page_path: url,
    });
  }
};

// Track custom events
export const event = ({ action, category, label, value }) => {
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', action, {
      event_category: category,
      event_label: label,
      value: value,
    });
  }
};

// Track query submissions
export const trackQuerySubmission = (genre, agentName) => {
  event({
    action: 'query_submitted',
    category: 'engagement',
    label: `${genre} - ${agentName}`,
  });
};

// Track agent follows
export const trackAgentFollow = (agentName) => {
  event({
    action: 'agent_followed',
    category: 'engagement',
    label: agentName,
  });
};

// Track search queries
export const trackSearch = (searchTerm, resultsCount) => {
  event({
    action: 'search_performed',
    category: 'engagement',
    label: searchTerm,
    value: resultsCount,
  });
};
