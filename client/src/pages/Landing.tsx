import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code, Palette, Video } from 'lucide-react';

const Landing: React.FC = () => {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col">
            {/* Hero Section */}
            <section className="flex-1 flex flex-col items-center justify-center text-center px-4 py-32 max-w-5xl mx-auto space-y-8">
                <div className="space-y-4 max-w-3xl">
                    <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80">
                        v2.0 Now Available
                    </div>
                    <h1 className="text-4xl font-bold tracking-tighter sm:text-6xl md:text-7xl lg:text-8xl">
                        Skill Sync
                    </h1>
                    <p className="mx-auto max-w-[700px] text-muted-foreground md:text-xl">
                        A professional network for value-based skill exchange. No currency, just expertise.
                    </p>
                </div>
                <div className="flex gap-4">
                    <Link to="/register" className="btn-primary px-8 h-12 text-base">
                        Get Started
                    </Link>
                    <Link to="/explore" className="btn-secondary px-8 h-12 text-base">
                        Browse Skills
                    </Link>
                </div>
            </section>

            {/* Features Grid (Bento Style) */}
            <section className="py-24 border-t border-border bg-surface/50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="mb-12">
                        <h2 className="text-2xl font-semibold tracking-tight">Why Skill Sync?</h2>
                        <p className="text-muted-foreground">Engineered for professionals.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <FeatureCard
                            icon={<Code className="w-6 h-6" />}
                            title="Technical Exchange"
                            description="Direct peer-to-peer barter for development, architecture, and system design."
                            className="md:col-span-2"
                        />
                        <FeatureCard
                            icon={<Palette className="w-6 h-6" />}
                            title="Creative Assets"
                            description="Trade code for UI/UX design."
                        />
                        <FeatureCard
                            icon={<Video className="w-6 h-6" />}
                            title="Content & Media"
                            description="High-quality video production exchange."
                        />
                        <FeatureCard
                            icon={<ArrowRight className="w-6 h-6" />}
                            title="Mentorship"
                            description="Senior-level guidance and career growth."
                            className="md:col-span-2"
                        />
                    </div>
                </div>
            </section>
        </div>
    );
};

interface FeatureCardProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    className?: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({
    icon,
    title,
    description,
    className
}) => (
    <div className={`pro-card p-6 flex flex-col items-start ${className}`}>
        <div className="mb-4 text-primary">
            {icon}
        </div>
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
    </div>
);

export default Landing;
