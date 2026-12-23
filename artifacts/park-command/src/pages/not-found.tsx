import { Link } from "wouter";
import { AlertCircle } from "lucide-react";
import { Card } from "../components/Layout";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full p-8 text-center">
        <div className="flex justify-center mb-4">
          <AlertCircle className="h-16 w-16 text-destructive" />
        </div>
        <h1 className="text-3xl font-display font-bold text-foreground mb-2">404 Not Found</h1>
        <p className="text-muted-foreground mb-6">
          The module you're looking for doesn't exist or you don't have access.
        </p>
        <Link 
          href="/" 
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-md"
        >
          Return to Dashboard
        </Link>
      </Card>
    </div>
  );
}
