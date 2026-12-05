import type { Activity } from '@siberia-pets/core';

import { usePaseo } from '@getpaseo/plugin/client';
import { useEffect, useState } from 'react';

interface Agent {
  attentionReason?: string | null;
  background?: boolean;
  backgroundWork?: { count?: number };
  id: string;
  status?: string;
}
interface Entry {
  agent: Agent;
}
interface Observation {
  release: () => Promise<void> | void;
  subscribe: (handlers: {
    snapshot: (value: { entries: Entry[] }) => void;
    update: (message: {
      type: string;
      payload: { kind: string; agent?: Agent; agentId?: string };
    }) => void;
  }) => unknown;
}

// Read-only observation of the selected host, using its existing SDK connection.
export function useAgentActivity(enabled: boolean): Activity {
  const paseo = usePaseo();
  const [activity, setActivity] = useState<Activity>('idle');
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    let observation: Observation | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let busy = false;
    const agents = new Map<string, Agent>();
    const publish = () => {
      if (!live) return;
      const rows = [...agents.values()].filter((a) => a.status !== 'closed' && !a.background);
      setActivity(
        rows.some((a) => a.attentionReason === 'permission')
          ? 'permission'
          : rows.some((a) => a.status === 'error' || a.attentionReason === 'error')
            ? 'error'
            : rows.some(
                  (a) =>
                    a.status === 'running' ||
                    a.status === 'initializing' ||
                    (a.backgroundWork?.count ?? 0) > 0
                )
              ? 'working'
              : rows.some((a) => a.attentionReason === 'finished')
                ? 'completed'
                : 'idle'
      );
    };
    const snapshot = (entries: Entry[]) => {
      agents.clear();
      for (const { agent } of entries) agents.set(agent.id, agent);
      publish();
    };
    const isLive = () => live;
    const poll = async () => {
      if (!live || busy) return;
      busy = true;
      try {
        const result = await paseo.agents.list({ filter: { includeArchived: false } });
        if (isLive()) snapshot(result.entries);
      } catch {
        if (isLive()) setActivity('idle');
      } finally {
        busy = false;
      }
    };
    const fallback = () => {
      if (!live) return;
      void poll();
      timer = setInterval(() => void poll(), 2000);
    };
    const connect = async () => {
      try {
        const result = (await paseo.agents.list({
          filter: { includeArchived: false },
          subscribe: {}
        })) as unknown as { entries: Entry[]; subscription?: Observation };
        if (!live) {
          await result.subscription?.release();
          return;
        }
        observation = result.subscription;
        snapshot(result.entries);
        if (!observation) {
          fallback();
          return;
        }
        observation.subscribe({
          snapshot: ({ entries }) => {
            if (live) snapshot(entries);
          },
          update: (message) => {
            if (!live || message.type !== 'agent_update') return;
            const p = message.payload;
            if (p.kind === 'upsert' && p.agent) agents.set(p.agent.id, p.agent);
            else if (p.kind === 'remove' && p.agentId) agents.delete(p.agentId);
            publish();
          }
        });
      } catch {
        try {
          await observation?.release();
        } catch {}
        observation = undefined;
        fallback();
      }
    };
    void connect();
    return () => {
      live = false;
      if (timer) clearInterval(timer);
      void Promise.resolve(observation?.release()).catch(() => {});
    };
  }, [paseo, enabled]);
  return enabled ? activity : 'idle';
}
