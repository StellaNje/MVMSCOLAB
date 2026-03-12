import { Link } from "wouter";

export default function NotFound() {
    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-8">
            <div className="text-center space-y-4">
                <h1 className="text-6xl font-bold text-primary">404</h1>
                <p className="text-lg text-muted-foreground">Page not found</p>
                <Link href="/">
                    <a className="inline-block mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:opacity-90 transition">
                        Return to Dashboard
                    </a>
                </Link>
            </div>
        </div>
    );
}
