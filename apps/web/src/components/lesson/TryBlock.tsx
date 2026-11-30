'use client';

import type { Block } from '@/lib/learn/blocks';
import { LabelTheParts } from './try/LabelTheParts';
import { MousePractice } from './try/MousePractice';
import { TypingTrainer } from './try/TypingTrainer';
import { FileExplorerSim } from './try/FileExplorerSim';
import { BrowserSim } from './try/BrowserSim';
import { SpotTheScam } from './try/SpotTheScam';
import { EmailSim } from './try/EmailSim';
import { ProjectSim } from './try/ProjectSim';
import { PracticeFrame } from './try/shared';

/** Picks the practice exercise a :::try block names (docs/LESSON_CONTENT_SPEC.md section 4). */
export function TryBlock({ block, nodeId }: { block: Extract<Block, { type: 'try' }>; nodeId?: string }) {
  // Each simulator reads its own fields from the lesson file.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b = block as any;
  switch (block.sim) {
    case 'label-the-parts':
      return <LabelTheParts instructions={b.instructions} labels={b.labels ?? ['Monitor', 'System unit', 'Keyboard', 'Mouse']} />;
    case 'mouse-practice':
      return <MousePractice instructions={b.instructions} levels={b.levels ?? []} />;
    case 'typing-trainer':
      return <TypingTrainer instructions={b.instructions} levels={b.levels ?? []} then={b.then} nodeId={nodeId} />;
    case 'file-explorer-sim':
      return <FileExplorerSim instructions={b.instructions} mode={b.mode} start={b.start} tasks={b.tasks} />;
    case 'browser-sim':
      return <BrowserSim instructions={b.instructions} start={b.start} tasks={b.tasks} pages={b.pages} searches={b.searches} />;
    case 'spot-the-scam':
      return <SpotTheScam instructions={b.instructions} messages={b.messages} />;
    case 'email-sim':
      return <EmailSim {...b} />;
    case 'project':
      return <ProjectSim instructions={b.instructions} steps={b.steps} success={b.success} nodeId={nodeId} />;
    default:
      return (
        <PracticeFrame title="Practice" instructions={b.instructions}>
          <p className="text-ink/65">This practice is being built. Ask your facilitator to show you on a hub computer.</p>
        </PracticeFrame>
      );
  }
}
