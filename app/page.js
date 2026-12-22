"use client";
import Link from "next/link";
import { useAuth } from "./hooks/useAuth";
import NavBar from "./components/Navigation/NavBar";
import Footer from "./components/Footer";
import { Button, Card, CardContent, Container, Badge } from "@/components/ui";

export default function LandingPage() {
  const { user, unreadCount } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      <NavBar user={user} unreadCount={unreadCount} />

      {/* Hero Section */}
      <section className="hero-gradient text-white">
        <Container className="py-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold mb-4 text-white">
                Stop Guessing What{" "}
                <span className="text-gold">Agents Want</span>
              </h1>
              <p className="text-lg text-white/90 mb-6">
                See real query letters that got requests from top agents. Learn what actually works, not just what they say they want.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button asChild size="lg">
                  <Link href="/signup">Get Started</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-white text-white hover:bg-white/20 hover:border-white/80">
                  <Link href="/search">Browse Letters</Link>
                </Button>
              </div>
            </div>

            <Card className="bg-card text-foreground">
              <CardContent className="p-6">
                <h3 className="text-base font-semibold mb-4">Recent Queries</h3>
                <div className="space-y-3">
                  <div className="flex items-start space-x-3 p-3 bg-muted rounded-lg">
                    <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-green-700 dark:text-green-400 font-semibold text-xs">SJ</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">Sarah Johnson</span>
                        <Badge variant="default">FULL REQUEST</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">Agent: Kristin Nelson • Genre: YA Fantasy • Response: 3 days</p>
                      <p className="text-xs text-muted-foreground">&quot;When seventeen-year-old Mira discovers she can...&quot;</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3 bg-muted rounded-lg">
                    <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-blue-700 dark:text-blue-400 font-semibold text-xs">MJ</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">Mike Chen</span>
                        <Badge variant="secondary">PARTIAL REQUEST</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">Agent: Jessica Alvarez • Genre: Sci-Fi • Response: 1 week</p>
                      <p className="text-xs text-muted-foreground">&quot;In a world where memories can be...&quot;</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3 p-3 bg-muted rounded-lg">
                    <div className="w-8 h-8 bg-muted-foreground/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-muted-foreground font-semibold text-xs">AL</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">Alex Rivera</span>
                        <Badge variant="outline">FORM REJECTION</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">Agent: Michelle Schusterman • Genre: MG Contemporary • Response: 2 weeks</p>
                      <p className="text-xs text-muted-foreground">&quot;Twelve-year-old Carlos never expected...&quot;</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </Container>
      </section>

      {/* The Problem Section */}
      <section className="py-12 bg-background">
        <Container>
          <h2 className="text-2xl font-bold text-center mb-8">
            The Problem Every Writer Faces
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <div className="w-10 h-10 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-destructive text-lg font-bold">✕</span>
                </div>
                <h3 className="text-base font-semibold mb-2">Generic Wish Lists</h3>
                <p className="text-sm text-muted-foreground">
                  &quot;I want strong female protagonists&quot; doesn&apos;t tell you what they actually request.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <div className="w-10 h-10 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-yellow-600 dark:text-yellow-400 text-lg font-bold">?</span>
                </div>
                <h3 className="text-base font-semibold mb-2">Endless Guesswork</h3>
                <p className="text-sm text-muted-foreground">
                  Spend hours researching agents only to send the wrong type of story.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-blue-600 dark:text-blue-400 text-lg">😞</span>
                </div>
                <h3 className="text-base font-semibold mb-2">Wasted Time</h3>
                <p className="text-sm text-muted-foreground">
                  {`Months of rejections because you're targeting the wrong agents.`}
                </p>
              </CardContent>
            </Card>
          </div>
        </Container>
      </section>

      {/* See What Actually Works Section */}
      <section className="py-12 bg-muted/50" id="how-it-works">
        <Container>
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">
              See What Actually Works
            </h2>
            <p className="text-lg text-muted-foreground">
              Real query letters. Real results. Real insights.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-primary text-lg">🔍</span>
                </div>
                <h3 className="text-base font-semibold mb-2">Browse by Agent</h3>
                <p className="text-sm text-muted-foreground">
                  See exactly what Kristin Nelson, Jessica Alvarez, and 200+ other agents have requested. Filter by genre, response type, and success rate.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-green-600 dark:text-green-400 text-lg">📊</span>
                </div>
                <h3 className="text-base font-semibold mb-2">Success Patterns</h3>
                <p className="text-sm text-muted-foreground">
                  Discover what successful queries have in common. See hook styles, comp titles, and bio formats that get results.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 text-center">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <span className="text-primary text-lg">💬</span>
                </div>
                <h3 className="text-base font-semibold mb-2">Community Insights</h3>
                <p className="text-sm text-muted-foreground">
                  {`Learn from other writers' experiences. See feedback, response times, and follow-up strategies that work.`}
                </p>
              </CardContent>
            </Card>
          </div>
        </Container>
      </section>
      
      <Footer />
    </div>
  );
}
