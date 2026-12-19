/** Ready-made roadmaps you can start a subject from. */
export interface Roadmap {
  name: string;
  icon: string;
  color: string;
  blurb: string;
  topics: string[];
}

export const STARTERS: Roadmap[] = [
  {
    name: 'DSA',
    icon: 'puzzle',
    color: '#ff9ec4',
    blurb: 'Patterns for coding interviews, from arrays to DP.',
    topics: [
      'Arrays & Hashing',
      'Two Pointers',
      'Sliding Window',
      'Stack',
      'Binary Search',
      'Linked List',
      'Trees',
      'Tries',
      'Heap / Priority Queue',
      'Backtracking',
      'Graphs',
      'Dynamic Programming',
      'Greedy',
      'Intervals',
      'Bit Manipulation',
    ],
  },
  {
    name: 'Gen AI',
    icon: 'bot',
    color: '#c9b6ff',
    blurb: 'From embeddings and transformers to RAG and agents.',
    topics: [
      'Neural network basics',
      'Tokenization & embeddings',
      'Attention & Transformers',
      'How LLMs are trained',
      'Prompt engineering',
      'Retrieval-augmented generation (RAG)',
      'Vector databases',
      'Fine-tuning & LoRA',
      'Tool use & agents',
      'Evaluation of LLM apps',
      'Diffusion models',
    ],
  },
  {
    name: 'Machine Learning',
    icon: 'chart',
    color: '#8fe3c4',
    blurb: 'The classic ML foundations under Gen AI.',
    topics: [
      'Linear & logistic regression',
      'Gradient descent',
      'Bias, variance & overfitting',
      'Decision trees & ensembles',
      'Clustering',
      'Model evaluation metrics',
      'Feature engineering',
      'Backpropagation',
    ],
  },
  {
    name: 'System Design',
    icon: 'cog',
    color: '#ffd966',
    blurb: 'Scaling, storage and the building blocks of big systems.',
    topics: [
      'Scalability basics',
      'Load balancing',
      'Caching',
      'Databases & sharding',
      'Message queues',
      'Consistency & CAP',
      'API design',
      'Design a URL shortener',
      'Design a chat app',
    ],
  },
];
