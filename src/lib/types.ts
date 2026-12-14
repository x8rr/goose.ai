export type Role = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  model: string;
  createdAt: number;
  updatedAt: number;
}

export interface Model {
  id: string;
  name: string;
  provider: string;
}

export const MODELS: Model[] = [
  { id: 'gpt-6-luna', name: 'GPT-6 Luna', provider: 'OpenAI' },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', provider: 'Anthropic' },
  { id: 'mistral-small-2603', name: 'Mistral Small', provider: 'Mistral AI' },
  { id: 'gpt-5.4-mini', name: 'GPT 5.4 Mini', provider: 'OpenAI' },
  { id: 'tinfoil/gemma4-31b', name: 'Gemma 4 31B', provider: 'Google' },
  { id: 'tinfoil/gpt-oss-120b', name: 'GPT OSS 120B', provider: 'Tinfoil' },
];

export const DEFAULT_MODEL = MODELS[0].id;
