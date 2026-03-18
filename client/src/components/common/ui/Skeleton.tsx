import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
    variant?: 'text' | 'circular' | 'rectangular';
    width?: string | number;
    height?: string | number;
}

const Skeleton: React.FC<SkeletonProps> = ({
    className,
    variant = 'text',
    width,
    height,
    ...props
}) => {
    const baseStyles = "animate-pulse bg-white/10 rounded-md";

    const variants = {
        text: "h-4 w-full",
        circular: "rounded-full",
        rectangular: "w-full h-full",
    };

    return (
        <div
            className={cn(baseStyles, variants[variant], className)}
            style={{ width, height }}
            {...props}
        />
    );
};

export default Skeleton;
