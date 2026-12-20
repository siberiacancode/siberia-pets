import type { ProgressSession } from './progress-session';

// Read the sidebar's latest counters between host checkpoints without running another simulation.
export const liveProgress = new Map<string, ProgressSession>();
