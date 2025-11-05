import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Brain, 
  Shield, 
  DollarSign, 
  TrendingUp, 
  CheckCircle2,
  ArrowRight,
  Activity,
  FileText,
  Clock,
  Play
} from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";

export default function LandingPage() {
  const [showDemoVideo, setShowDemoVideo] = useState(false);
  return (
    <div className="min-h-screen">
      <header className="border-b border-border sticky top-0 bg-background/95 backdrop-blur z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 hover-elevate rounded-md p-1 -m-1">
            <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-semibold text-sm">CS</span>
            </div>
            <span className="font-semibold text-lg">CareSync™</span>
          </Link>
          <nav className="flex items-center gap-6">
            <a href="/api/login" className="text-sm hover:text-primary transition-colors" data-testid="link-login">
              Log In
            </a>
          </nav>
        </div>
      </header>

      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-cyan-500/5" />
        <div className="container mx-auto px-4 relative">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <h1 className="text-4xl md:text-6xl font-semibold tracking-tight">
              AI-Enabled Patient Journey Orchestration
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Purpose-built for federal and commercial healthcare. Reduce patient out-of-pocket costs 
              while improving experience scores through intelligent prior authorization and cost transparency.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
              <Button size="lg" asChild data-testid="button-get-started">
                <a href="/api/login">
                  Get Started
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button 
                size="lg" 
                variant="outline" 
                onClick={() => setShowDemoVideo(true)}
                data-testid="button-view-demo"
              >
                <Play className="mr-2 h-4 w-4" />
                View Demo
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-semibold mb-4">Platform Capabilities</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Enterprise-grade features designed for federal healthcare compliance and cost optimization
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <Brain className="h-8 w-8 text-primary mb-2" />
                <CardTitle>AI Authorization</CardTitle>
                <CardDescription>
                  Intelligent prediction of approval likelihood and requirement identification
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card>
              <CardHeader>
                <DollarSign className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Cost Transparency</CardTitle>
                <CardDescription>
                  Real-time OOP estimates with insurance coverage breakdown
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card>
              <CardHeader>
                <Shield className="h-8 w-8 text-primary mb-2" />
                <CardTitle>CMS Compliant</CardTitle>
                <CardDescription>
                  Aligned with CMS-0057-F timelines and TEFCA exchange standards
                </CardDescription>
              </CardHeader>
            </Card>
            
            <Card>
              <CardHeader>
                <TrendingUp className="h-8 w-8 text-primary mb-2" />
                <CardTitle>Cost Optimization</CardTitle>
                <CardDescription>
                  AI-driven recommendations for cost-effective treatment alternatives
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-semibold mb-4">Key Features</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Comprehensive tools for patients, providers, and administrators
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
                <Activity className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Care Journey Tracking</h3>
              <p className="text-sm text-muted-foreground">
                Visual timeline of treatment progress with real-time status updates and milestone tracking
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
                <FileText className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">Prior Authorization</h3>
              <p className="text-sm text-muted-foreground">
                Streamlined submission and tracking with AI-powered approval predictions and documentation support
              </p>
            </div>
            
            <div className="space-y-3">
              <div className="h-12 w-12 rounded-md bg-primary/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg">CMS Timeline Compliance</h3>
              <p className="text-sm text-muted-foreground">
                Automated deadline tracking and alerts to ensure regulatory compliance and timely processing
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <h2 className="text-3xl font-semibold">
                  Measurable Results
                </h2>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 mt-1 flex-shrink-0" />
                    <div>
                      <div className="font-semibold">94% Average Approval Rate</div>
                      <div className="text-sm text-primary-foreground/80">
                        Through AI-optimized documentation and requirement analysis
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 mt-1 flex-shrink-0" />
                    <div>
                      <div className="font-semibold">40% Reduction in OOP Costs</div>
                      <div className="text-sm text-primary-foreground/80">
                        Via cost-effective alternative recommendations
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="h-5 w-5 mt-1 flex-shrink-0" />
                    <div>
                      <div className="font-semibold">2.3 Day Average Processing</div>
                      <div className="text-sm text-primary-foreground/80">
                        Well within CMS compliance timelines
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="bg-primary-foreground/10 backdrop-blur rounded-lg p-8 border border-primary-foreground/20">
                <div className="space-y-4">
                  <div>
                    <div className="text-4xl font-bold">$1.2M</div>
                    <div className="text-sm text-primary-foreground/80">Cost savings YTD</div>
                  </div>
                  <div>
                    <div className="text-4xl font-bold">156</div>
                    <div className="text-sm text-primary-foreground/80">Authorizations this month</div>
                  </div>
                  <div>
                    <div className="text-4xl font-bold">342</div>
                    <div className="text-sm text-primary-foreground/80">Active patients in care</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-semibold text-sm">CS</span>
              </div>
              <span className="font-semibold">CareSync™</span>
            </div>
            <div className="text-sm text-muted-foreground">
              FedRAMP Authorized • HIPAA Compliant • TEFCA Exchange Ready
            </div>
          </div>
        </div>
      </footer>

      <Dialog open={showDemoVideo} onOpenChange={setShowDemoVideo}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>CareSync™ Platform Demo</DialogTitle>
            <DialogDescription>
              See how CareSync streamlines prior authorization and improves patient care coordination
            </DialogDescription>
          </DialogHeader>
          <div className="aspect-video bg-muted rounded-lg overflow-hidden">
            <iframe
              width="100%"
              height="100%"
              src="https://www.youtube.com/watch?v=JIf5BWZJfk0"
              title="CareSync Demo Video"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
