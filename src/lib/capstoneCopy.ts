// Wording for the four activity questions. Shared by the admin panel and,
// later, the Operations Manager form.
import type { ActivityKey } from './capstoneCalc';

export const ACTIVITY_COPY: { key: ActivityKey; label: string; prompt: string }[] = [
  {
    key: 'REDOING_WORK',
    label: 'Redoing work',
    prompt:
      'In a typical week, how many people redo work that an AI tool produced incorrectly or unusably, and how many hours does each spend on it? Example: rewriting a draft, re-running a failed analysis.',
  },
  {
    key: 'CHECKING_OUTPUT',
    label: 'Checking and correcting output',
    prompt:
      'How many people review or correct AI output before it can be used, and how many hours each per week? Example: fact-checking a summary, fixing generated code. Some checking is appropriate; we are measuring the time it takes today.',
  },
  {
    key: 'WORKAROUNDS',
    label: 'Manual workarounds',
    prompt:
      'How many people step in manually when an AI step fails or a vendor changes something, and for how many hours each per week? Example: re-entering data, switching to a manual process.',
  },
  {
    key: 'ESCALATIONS',
    label: 'Escalations and meetings',
    prompt:
      'How many people spend time on escalations, meetings or approvals that exist because of AI errors or vendor changes, and how many hours each per week?',
  },
];
