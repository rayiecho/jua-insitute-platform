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
import { PhoneSecuritySim } from './try/PhoneSecuritySim';
import { PcFixSim } from './try/PcFixSim';
import { PracticeFrame } from './try/shared';
import { WorkspaceSim } from './try/workspace/WorkspaceSim';

const WORKSPACE = new Set(['drive-sim', 'docs-sim', 'sheets-sim', 'slides-sim', 'calendar-sim', 'forms-sim']);

/** Picks the practice exercise a :::try block names (docs/LESSON_CONTENT_SPEC.md section 4). */
export function TryBlock({ block, nodeId }: { block: Extract<Block, { type: 'try' }>; nodeId?: string }) {
  // Each simulator reads its own fields from the lesson file.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b = block as any;
  // Google Workspace practice (and Gmail inbox / Workspace projects): one shared practice account.
  if (WORKSPACE.has(block.sim) || (block.sim === 'email-sim' && b.mode === 'inbox') || (block.sim === 'project' && (b.steps ?? []).some((s: { uses?: string }) => s.uses))) {
    return <WorkspaceSim block={b} nodeId={nodeId} />;
  }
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
      return <SpotTheScam instructions={b.instructions} messages={b.messages} labels={b.labels} />;
    case 'phone-security-sim':
      return <PhoneSecuritySim instructions={b.instructions} tasks={b.tasks} success={b.success} />;
    case 'pc-fix-sim':
      return <PcFixSim instructions={b.instructions} tasks={b.tasks} folder={b.folder} success={b.success} />;
    case 'email-sim':
      return <EmailSim {...b} />;
    case 'project':
      return <ProjectSim title={b.title} instructions={b.instructions} steps={b.steps} success={b.success} nodeId={nodeId} />;
    default:
      return (
        <PracticeFrame title="Practice" instructions={b.instructions}>
          <p className="text-ink/65">This practice is being built. Ask your facilitator to show you on a hub computer.</p>
        </PracticeFrame>
      );
  }
}
