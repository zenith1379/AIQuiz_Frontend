// Sample data for quiz analytics and charts
export const quizData = {
  monthly: [
    { month: 'January', quizzes: 5, participants: 42, date: '2025-01' },
    { month: 'February', quizzes: 8, participants: 65, date: '2025-02' },
    { month: 'March', quizzes: 12, participants: 95, date: '2025-03' },
    { month: 'April', quizzes: 10, participants: 78, date: '2025-04' },
    { month: 'May', quizzes: 15, participants: 120, date: '2025-05' },
    { month: 'June', quizzes: 18, participants: 145, date: '2025-06' }
  ],

  yearly: [
    { year: '2023', quizzes: 120, participants: 890 },
    { year: '2024', quizzes: 285, participants: 2150 },
    { year: '2025', quizzes: 68, participants: 445 }
  ],

  quizTypes: [
    { name: 'Quiz', value: 45, color: '#6366f1', percentage: 38 },
    { name: 'Flashcards', value: 25, color: '#ec4899', percentage: 21 },
    { name: 'Match', value: 18, color: '#10b981', percentage: 15 },
    { name: 'Others', value: 12, color: '#f59e0b', percentage: 10 },
    { name: 'Spin Wheel', value: 10, color: '#8b5cf6', percentage: 8 },
    { name: 'Speaking', value: 8, color: '#06b6d4', percentage: 8 }
  ],

  recentActivities: [
    {
      id: 1,
      title: 'Biology Chapter 1 - Cells',
      type: 'Quiz',
      created: '2 days ago',
      participants: 32,
      averageScore: 82,
      status: 'Active'
    },
    {
      id: 2,
      title: 'Spanish Vocabulary Set 5',
      type: 'Flashcards',
      created: '5 days ago',
      participants: 28,
      averageScore: 76,
      status: 'Active'
    },
    {
      id: 3,
      title: 'Math Formulas Matching',
      type: 'Match',
      created: '1 week ago',
      participants: 45,
      averageScore: 85,
      status: 'Active'
    },
    {
      id: 4,
      title: 'History Timeline Events',
      type: 'Quiz',
      created: '2 weeks ago',
      participants: 38,
      averageScore: 79,
      status: 'Archived'
    },
    {
      id: 5,
      title: 'Chemistry Elements Cards',
      type: 'Flashcards',
      created: '3 weeks ago',
      participants: 52,
      averageScore: 88,
      status: 'Active'
    },
    {
      id: 6,
      title: 'Physics Laws Quiz',
      type: 'Quiz',
      created: '1 month ago',
      participants: 41,
      averageScore: 81,
      status: 'Active'
    },
    {
      id: 7,
      title: 'Literature Characters',
      type: 'Match',
      created: '1 month ago',
      participants: 35,
      averageScore: 77,
      status: 'Archived'
    },
    {
      id: 8,
      title: 'Geography Capitals',
      type: 'Flashcards',
      created: '6 weeks ago',
      participants: 48,
      averageScore: 84,
      status: 'Active'
    }
  ],

  stats: {
    totalQuizzes: 68,
    totalParticipants: 445,
    averageScore: 81.25,
    activeThisMonth: 18,
    averageParticipantsPerQuiz: 6.5,
    completionRate: 87.3
  },

  templates: [
    {
      id: 1,
      name: 'Quiz',
      description: 'A series of multiple choice questions. Tap the correct answer to proceed.',
      icon: '📝',
      color: '#FFE5B4',
      usageCount: 45,
      popularity: 'Very Popular'
    },
    {
      id: 2,
      name: 'Flashcards',
      description: 'Test yourself using cards with prompts on the front and answers on the back.',
      icon: '🎴',
      color: '#E0E7FF',
      usageCount: 34,
      popularity: 'Popular'
    },
    {
      id: 3,
      name: 'Match',
      description: 'Drag and drop each keyword next to its definition.',
      icon: '🎯',
      color: '#FFE5E5',
      usageCount: 28,
      popularity: 'Popular'
    },
    {
      id: 4,
      name: 'Anagram',
      description: 'Unscramble the letters to complete the word or phrase.',
      icon: '🔤',
      color: '#E5F5FF',
      usageCount: 15,
      popularity: 'Moderate'
    },
    {
      id: 5,
      name: 'True or False',
      description: 'Determine whether the sentence is true or false.',
      icon: '✓✗',
      color: '#E5FFE5',
      usageCount: 22,
      popularity: 'Popular'
    },
    {
      id: 6,
      name: 'Complete the Sentence',
      description: 'Drag words into the blanks to complete the sentence.',
      icon: '📄',
      color: '#FFF5E5',
      usageCount: 18,
      popularity: 'Moderate'
    },
    {
      id: 7,
      name: 'Spin the Wheel',
      description: 'Spin a wheel to reveal questions and challenges.',
      icon: '🎡',
      color: '#F5E5FF',
      usageCount: 12,
      popularity: 'Moderate'
    },
    {
      id: 8,
      name: 'Speaking Cards',
      description: 'Practice pronunciation and speaking skills.',
      icon: '🎤',
      color: '#E5FFFC',
      usageCount: 10,
      popularity: 'Moderate'
    }
  ]
};
