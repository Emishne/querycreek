"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, X, CheckCircle2, ChevronRight, ChevronLeft } from "lucide-react";
import { queryApi } from "@/lib/api/frontend";

import { useAuth } from "../hooks/useAuth";
import ProtectedRoute from "../components/Auth/ProtectedRoute";
import NavBar from "../components/Navigation/NavBar";
import Footer from "../components/Footer";
import GenreSelector from "../components/Forms/GenreSelector";
import AgentSearch from "../components/Forms/AgentSearch";
import DatePicker from "../components/Forms/DatePicker";
import FormField from "../components/Forms/FormField";
import { Button, Card, CardContent, CardHeader, CardTitle, Alert, AlertDescription, Separator, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui";
import logger from '@/lib/logger';
import { RESPONSE_STATUS_OPTIONS, FEEDBACK_TYPE_OPTIONS } from '@/lib/constants';

export default function ShareQueryPage() {
  return (
    <ProtectedRoute>
      <ShareQueryContent />
    </ProtectedRoute>
  );
}

function ShareQueryContent() {
  const { user, unreadCount } = useAuth();
  const router = useRouter();
  
  const [agentName, setAgentName] = useState("");
  const [agency, setAgency] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [selectedSubgenre, setSelectedSubgenre] = useState("");
  const [dateQueried, setDateQueried] = useState("");
  const [responseStatus, setResponseStatus] = useState("Full request");
  const [dateResponded, setDateResponded] = useState("");
  const [agentFeedback, setAgentFeedback] = useState("");
  const [feedbackType, setFeedbackType] = useState("No feedback");
  const [queryLetterText, setQueryLetterText] = useState("");
  const [submitAnonymously, setSubmitAnonymously] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showNewMessageNotification, setShowNewMessageNotification] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 2;

  // Reset form to initial state
  const resetForm = () => {
    setAgentName("");
    setAgency("");
    setSelectedGenre("");
    setSelectedSubgenre("");
    setDateQueried("");
    setResponseStatus("Full request");
    setDateResponded("");
    setAgentFeedback("");
    setFeedbackType("No feedback");
    setQueryLetterText("");
    setSubmitAnonymously(true);
    setError("");
    setCurrentStep(1);
  };

  // Validate Step 1 fields
  const validateStep1 = () => {
    if (!agentName.trim()) {
      setError("Please enter the agent name");
      return false;
    }
    if (!agency.trim()) {
      setError("Please enter the agency name");
      return false;
    }
    if (!selectedGenre) {
      setError("Please select at least one genre");
      return false;
    }
    if (!queryLetterText.trim()) {
      setError("Please enter your query letter text");
      return false;
    }
    setError("");
    return true;
  };

  // Handle next step
  const handleNextStep = () => {
    if (validateStep1()) {
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Handle previous step
  const handlePrevStep = () => {
    setError("");
    setCurrentStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle success dialog close
  const handleSuccessDialogClose = () => {
    setShowSuccessDialog(false);
    resetForm();
  };

  // Handle agent selection from dropdown
  const handleAgentSelect = (agent) => {
    setAgentName(agent.name);
    setAgency(agent.agency);
  };

  // Handle agent name change
  const handleAgentNameChange = (value) => {
    setAgentName(value);
    // If agent name is cleared, also clear the agency
    if (value.trim() === "") {
      setAgency("");
    }
  };

  // Note: Real-time subscriptions would need to be implemented via WebSocket or polling
  // For now, this feature is disabled pending backend implementation
  useEffect(() => {
    if (!user) return;
    logger.debug('Real-time subscriptions pending backend implementation');
  }, [user]);

  // Auto-set feedback type based on agent feedback content
  useEffect(() => {
    if (agentFeedback.trim()) {
      setFeedbackType("Some feedback");
    } else {
      setFeedbackType("No feedback");
    }
  }, [agentFeedback]);

  // Clear dateResponded if it's before the new dateQueried (response can't come before the query)
  useEffect(() => {
    if (dateQueried && dateResponded) {
      const queriedDate = new Date(dateQueried);
      const respondedDate = new Date(dateResponded);
      
      queriedDate.setHours(0, 0, 0, 0);
      respondedDate.setHours(0, 0, 0, 0);
      
      if (respondedDate < queriedDate) {
        setDateResponded("");
      }
    }
  }, [dateQueried]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      if (!user) {
        setError("You must be logged in to share a query");
        return;
      }

      // Validate required fields
      if (!agentName.trim()) {
        setError("Please enter the agent name");
        return;
      }

      if (!agency.trim()) {
        setError("Please enter the agency name");
        return;
      }

      if (!selectedGenre) {
        setError("Please select at least one genre");
        return;
      }

      if (!dateQueried.trim()) {
        setError("Please select the date queried");
        return;
      }

      if (!queryLetterText.trim()) {
        setError("Please enter your query letter text");
        return;
      }

      const queryData = {
        agent_name: agentName,
        agency: agency,
        genre: selectedGenre,
        date_queried: dateQueried,
        date_responded: dateResponded || null,
        response_type: responseStatus,
        agent_feedback: agentFeedback || null,
        feedback_type: feedbackType,
        query_letter_text: queryLetterText,
        submit_anonymously: submitAnonymously
      };

      logger.debug("Query submission started");

      await queryApi.create(queryData);

      // Success - show centered dialog
      setShowSuccessDialog(true);

    } catch (error) {
      if (error.isValidationError?.()) {
        setError(error.details?.join(", ") || "Please check your input");
      } else {
        setError(error.message || "An error occurred while sharing your query");
      }
      logger.error("Share error:", error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={handleSuccessDialogClose}>
        <DialogContent className="sm:max-w-md" showCloseButton={false}>
          <DialogHeader className="text-center sm:text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-400" />
            </div>
            <DialogTitle className="text-2xl">Query Shared Successfully!</DialogTitle>
            <DialogDescription className="text-base pt-2">
              Thank you for sharing your query letter. Your submission helps other writers learn and improve their own queries.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-3 sm:justify-center pt-4">
            <Button variant="outline" size="lg" onClick={() => router.push("/myshares")}>
              View My Shares
            </Button>
            <Button size="lg" onClick={handleSuccessDialogClose}>
              Share Another Query
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Message Notification */}
      {showNewMessageNotification && (
        <Alert className="fixed top-4 right-4 z-50 w-auto shadow-lg animate-in slide-in-from-top-2">
          <Mail className="h-4 w-4" />
          <AlertDescription className="flex items-center gap-2">
            <span className="font-medium">New message received!</span>
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0 hover:bg-transparent"
              onClick={() => setShowNewMessageNotification(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Navigation */}
      <NavBar user={user} unreadCount={unreadCount} />

      <main className="flex-1">
        <div className="flex justify-center">
        {/* Left Sidebar */}
        <div className="hidden lg:flex lg:w-72 bg-card border-r p-8 flex-shrink-0">
          <div className="w-full">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-primary mb-2">
                Share Your Query Story
              </h1>
              <p className="text-muted-foreground">
                Help fellow writers learn from your experience
              </p>
            </div>

            <div className="mb-8">
              <h2 className="text-lg font-semibold mb-4">How it works:</h2>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 mt-0.5 ${
                    currentStep === 1 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-green-500 text-white"
                  }`}>
                    {currentStep > 1 ? "✓" : "1"}
                  </div>
                  <div>
                    <p className={currentStep === 1 ? "font-medium" : "text-muted-foreground"}>
                      Your Query
                    </p>
                    <p className="text-sm text-muted-foreground">Agent, genre & query letter</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 mt-0.5 ${
                    currentStep === 2 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground"
                  }`}>
                    2
                  </div>
                  <div>
                    <p className={currentStep === 2 ? "font-medium" : "text-muted-foreground"}>
                      The Outcome
                    </p>
                    <p className="text-sm text-muted-foreground">Response & feedback</p>
                  </div>
                </div>
              </div>
            </div>

            <Card className="bg-primary/5 dark:bg-primary/10 border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Lock className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-medium mb-1">Your Privacy</h3>
                    <p className="text-sm text-muted-foreground">
                      {`You control what's shared and can share anonymously at any time`}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Right Main Content */}
        <div className="w-full max-w-2xl p-8">
          {/* Step Indicator */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Step {currentStep} of {totalSteps}</span>
              <span className="text-sm text-muted-foreground">
                {currentStep === 1 ? "Your Query" : "The Outcome"}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300"
                style={{ width: `${(currentStep / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Your Query */}
            {currentStep === 1 && (
              <>
                <Card>
                  <CardHeader>
                    <CardTitle>Agent Information</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Tell us who you queried
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Agent Search Component (includes agency display) */}
                    <AgentSearch
                      agentName={agentName}
                      agency={agency}
                      onAgentNameChange={handleAgentNameChange}
                      onAgencyChange={setAgency}
                      onAgentSelect={handleAgentSelect}
                      required
                    />

                    {/* Genre Selector Component */}
                    <GenreSelector
                      selectedGenre={selectedGenre}
                      selectedSubgenre={selectedSubgenre}
                      onGenreChange={setSelectedGenre}
                      onSubgenreChange={setSelectedSubgenre}
                      required
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Your Query Letter</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Share the query letter you sent to this agent
                    </p>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      label="Query Letter"
                      type="textarea"
                      value={queryLetterText}
                      onChange={(e) => setQueryLetterText(e.target.value)}
                      placeholder="Paste your query letter here..."
                      rows={18}
                      required
                      helpText="Share your actual query letter text to help other writers learn from your approach"
                    />
                  </CardContent>
                </Card>

                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  {/* Step 1 Navigation */}
                  <div className="flex justify-end pt-2">
                    <Button
                      type="button"
                      onClick={handleNextStep}
                      size="lg"
                    >
                      Next: Add Outcome
                      <ChevronRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </>
              )}

              {/* Step 2: The Outcome */}
              {currentStep === 2 && (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle>Query Timeline</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        When did you send this query and what was the response?
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Date Queried */}
                      <DatePicker
                        label="Date Queried"
                        value={dateQueried}
                        onChange={setDateQueried}
                        required
                        helpText="When did you send this query?"
                      />

                      {/* Response Status */}
                      <FormField
                        label="Response Status"
                        type="select"
                        value={responseStatus}
                        onChange={(e) => setResponseStatus(e.target.value)}
                        options={RESPONSE_STATUS_OPTIONS}
                      />

                      {/* Date Responded */}
                      <DatePicker
                        label="Date Responded (Optional)"
                        value={dateResponded}
                        onChange={setDateResponded}
                        disabled={!dateQueried}
                        minDate={dateQueried}
                        helpText={!dateQueried 
                          ? "Please select a query date first" 
                          : "Leave blank if you haven't received a response yet"
                        }
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Agent Feedback (Optional)</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        Share any feedback the agent provided
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Agent Feedback */}
                      <FormField
                        label="Feedback"
                        type="textarea"
                        value={agentFeedback}
                        onChange={(e) => setAgentFeedback(e.target.value)}
                        placeholder="Any feedback the agent provided..."
                        rows={4}
                        helpText="Share any feedback, comments, or suggestions from the agent"
                      />

                      {/* Feedback Type */}
                      <FormField
                        label="Feedback Type"
                        type="radio"
                        value={feedbackType}
                        onChange={(e) => setFeedbackType(e.target.value)}
                        options={FEEDBACK_TYPE_OPTIONS}
                        helpText="Select the type of feedback you received from the agent"
                      />
                    </CardContent>
                  </Card>

                  {/* Sharing Preferences */}
                  <Alert className="bg-muted border-muted-foreground/20">
                    <AlertDescription>
                      <FormField
                        type="checkbox"
                        label="Share anonymously"
                        value={submitAnonymously}
                        onChange={(e) => setSubmitAnonymously(e.target.checked)}
                        helpText={`Your username won't be shown • Helps encourage honest feedback sharing`}
                      />
                    </AlertDescription>
                  </Alert>

                  {error && (
                    <Alert variant="destructive">
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  {/* Step 2 Navigation */}
                  <Separator />
                  <div className="flex items-center justify-between pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handlePrevStep}
                      size="lg"
                    >
                      <ChevronLeft className="mr-2 h-4 w-4" />
                      Back
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      size="lg"
                    >
                      {submitting ? "Sharing..." : "Share Query"}
                    </Button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
