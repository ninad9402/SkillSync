export const generateLectureContent = async (title: string, subject: string) => {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const keyPoints = [
        `Introduction to ${title} and its importance.`,
        `Core principles of ${subject} explained with examples.`,
        `Step-by-step breakdown of the main algorithm/process.`,
        `Real-world applications and case studies.`,
        `Common pitfalls and how to avoid them in ${subject}.`,
        `Future trends and advanced topics related to ${title}.`
    ];

    return {
        summary: `This is a comprehensive summary of the lecture titled "${title}". It covers the fundamental concepts of ${subject} and provides a deep dive into the core methodologies discussed. The lecture explains complex topics in an easy-to-understand manner, suitable for students of all levels.`,
        keyPoints,
        quiz: [
            {
                question: `What is the primary focus of "${title}"?`,
                options: [
                    `To confuse the student about ${subject}`,
                    `To explain the core concepts of ${subject}`,
                    `To discuss unrelated history`,
                    `None of the above`
                ],
                correctAnswer: 1
            },
            {
                question: `Which of the following is a key component of ${subject}?`,
                options: [
                    `Random variables`,
                    `The specific methodology discussed in the lecture`,
                    `Cooking recipes`,
                    `Ancient architecture`
                ],
                correctAnswer: 1
            },
            {
                question: `Why is ${title} important?`,
                options: [
                    `It isn't important`,
                    `It provides foundational knowledge`,
                    `It increases confusion`,
                    `It is just for fun`
                ],
                correctAnswer: 1
            }
        ],
        flashcards: keyPoints.slice(0, 4).map((point, idx) => ({
            front: `Key Point ${idx + 1}`,
            back: point
        })),
        generatedAt: new Date()
    };
};
