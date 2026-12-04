export type SlashCommandAction =
  | { type: 'poll' }
  | { type: 'gif' }
  | { type: 'insert-text'; text: string };

export type SlashCommand = {
  id: string;
  name: string;
  label: string;
  description: string;
  keywords: readonly string[];
  action: SlashCommandAction;
};

export const SLASH_COMMANDS: SlashCommand[] = [
  {
    id: 'poll',
    name: 'poll',
    label: 'Create poll',
    description: 'Ask a question with vote options',
    keywords: ['vote', 'survey'],
    action: { type: 'poll' },
  },
  {
    id: 'gif',
    name: 'gif',
    label: 'GIF',
    description: 'Search and insert a GIF',
    keywords: ['giphy', 'tenor', 'animate'],
    action: { type: 'gif' },
  },
  {
    id: 'tableflip',
    name: 'tableflip',
    label: 'Table flip',
    description: 'Insert a classic table flip',
    keywords: ['flip', 'rage', 'desk'],
    action: { type: 'insert-text', text: '(╯°□°)╯︵ ┻━┻' },
  },
  {
    id: 'shrug',
    name: 'shrug',
    label: 'Shrug',
    description: 'Insert a soft shrug',
    keywords: ['idk', 'whatever'],
    action: { type: 'insert-text', text: '¯\\_(ツ)_/¯' },
  },
  {
    id: 'unflip',
    name: 'unflip',
    label: 'Table unflip',
    description: 'Gently put the table back',
    keywords: ['fix', 'calm'],
    action: { type: 'insert-text', text: '┬─┬ ノ( ゜-゜ノ)' },
  },
  {
    id: 'code',
    name: 'code',
    label: 'Code block',
    description: 'Insert a soft fenced code block',
    keywords: ['fence', 'pre', 'snippet', 'block'],
    action: { type: 'insert-text', text: '```\n\n```' },
  },
  {
    id: 'spoiler',
    name: 'spoiler',
    label: 'Spoiler',
    description: 'Wrap a soft spoiler block',
    keywords: ['hide', 'blur', 'secret'],
    action: { type: 'insert-text', text: '||spoiler||' },
  },
];

export function filterSlashCommands(queryRaw: string): SlashCommand[] {
  const q = queryRaw.trim().toLowerCase();
  if (!q) return SLASH_COMMANDS;
  return SLASH_COMMANDS.filter((command) => {
    if (command.name.startsWith(q)) return true;
    if (command.label.toLowerCase().includes(q)) return true;
    return command.keywords.some((keyword) => keyword.startsWith(q));
  });
}
