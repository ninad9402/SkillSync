import React from 'react';
import { Star } from 'lucide-react';
import { motion } from 'framer-motion';

interface StarRatingProps {
    rating: number;
    maxRating?: number;
    size?: number;
    interactive?: boolean;
    onRatingChange?: (rating: number) => void;
}

const StarRating: React.FC<StarRatingProps> = ({
    rating,
    maxRating = 5,
    size = 16,
    interactive = false,
    onRatingChange,
}) => {
    return (
        <div className="flex items-center">
            {[...Array(maxRating)].map((_, index) => {
                const starValue = index + 1;
                const isFilled = starValue <= rating;

                return (
                    <motion.div
                        key={index}
                        whileHover={interactive ? { scale: 1.2, rotate: 10 } : {}}
                        whileTap={interactive ? { scale: 0.8 } : {}}
                    >
                        <Star
                            size={size}
                            className={`
                                transition-colors duration-200
                                ${isFilled ? 'text-yellow-400 fill-yellow-400' : 'text-zinc-600'}
                                ${interactive ? 'cursor-pointer hover:text-yellow-300' : ''}
                            `}
                            onClick={() => interactive && onRatingChange && onRatingChange(starValue)}
                        />
                    </motion.div>
                );
            })}
        </div>
    );
};

export default StarRating;
