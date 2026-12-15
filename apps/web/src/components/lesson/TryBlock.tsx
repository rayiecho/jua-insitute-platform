'use client';

import type { Block } from '@/lib/learn/blocks';
import { LabelTheParts } from './try/LabelTheParts';
import { MousePractice } from './try/MousePractice';
import { TypingPassages, TypingTrainer } from './try/TypingTrainer';
import { FileExplorerSim } from './try/FileExplorerSim';
import { BrowserSim } from './try/BrowserSim';
import { SpotTheScam } from './try/SpotTheScam';
import { EmailSim } from './try/EmailSim';
import { ProjectSim } from './try/ProjectSim';
import { PhoneSecuritySim } from './try/PhoneSecuritySim';
import { PcFixSim } from './try/PcFixSim';
import { PhoneSim } from './try/mobile/PhoneSim';
import { MoneySim } from './try/mobile/MoneySim';
import { MobileProject } from './try/mobile/MobileProject';
import { AiChatSim, AiProject } from './try/ai/AiChatSim';
import { EnglishPractice, EnglishProject } from './try/english/EnglishSims';
import { CodeEditorSim } from './try/web/CodeEditorSim';
import { GithubPagesSim, WebProject, WebsiteFolderSim } from './try/web/PublishSims';
import { PracticeCtx, PracticeFrame } from './try/shared';
import { WorkspaceSim } from './try/workspace/WorkspaceSim';
import { DataSheetSim } from './try/data/DataSheetSim';
import { FormBuildSim } from './try/data/FormBuildSim';

const WORKSPACE = new Set(['drive-sim', 'docs-sim', 'sheets-sim', 'slides-sim', 'calendar-sim', 'forms-sim']);

/** Picks the practice exercise a :::try block names (docs/LESSON_CONTENT_SPEC.md section 4). */
export function TryBlock({ blockIndex, doneBefore = false, required = false, ...props }: { block: Extract<Block, { type: 'try' }>; nodeId?: string; country?: 'KE' | 'RW'; blockIndex?: number; doneBefore?: boolean; required?: boolean }) {
  const practice = <Practice {...props} />;
  if (!props.nodeId || blockIndex == null) return practice;
  return <PracticeCtx.Provider value={{ nodeId: props.nodeId, blockIndex, doneBefore, required }}>{practice}</PracticeCtx.Provider>;
}

function Practice({ block, nodeId, country = 'KE' }: { block: Extract<Block, { type: 'try' }>; nodeId?: string; country?: 'KE' | 'RW' }) {
  // Each simulator reads its own fields from the lesson file.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const b = block as any;
  // Google Workspace practice (and Gmail inbox / Workspace projects): one shared practice account.
  // Phones, money and safety: the practice phone, the mobile money menu, and their project.
  const MOBILE = ['phone-sim', 'money-sim', 'spot-the-scam'];
  if (block.sim === 'project' && (b.steps ?? []).some((s: { uses?: string }) => MOBILE.includes(s.uses ?? ''))) {
    return <MobileProject instructions={b.instructions} steps={b.steps} success={b.success} nodeId={nodeId} country={country} />;
  }
  // Web basics: the code editor, organising site files, GitHub Pages, and the website project.
  if (block.sim === 'project' && (b.steps ?? []).some((s: { uses?: string }) => s.uses === 'code-editor')) {
    return <WebProject instructions={b.instructions} steps={b.steps} success={b.success} nodeId={nodeId} assets={b.assets} />;
  }
  if (block.sim === 'code-editor') return <CodeEditorSim mode={b.mode} start={b.start} tasks={b.tasks ?? []} nodeId={nodeId} instructions={b.instructions} success={b.success} />;
  if (block.sim === 'file-explorer-sim' && b.mode === 'website') return <WebsiteFolderSim instructions={b.instructions} start={b.start} tasks={b.tasks} success={b.success} />;
  if (block.sim === 'browser-sim' && b.mode === 'github-pages') return <GithubPagesSim instructions={b.instructions} start={b.start} tasks={b.tasks} success={b.success} />;
  // English: listening, speaking, building sentences, matching, dictation, writing and email.
  const ENGLISH = ['listen-sim', 'speak-sim', 'sentence-builder', 'word-match', 'dictation', 'writing-box'];
  if (block.sim === 'project' && (b.steps ?? []).some((s: { uses?: string }) => ['writing-box', 'speak-sim'].includes(s.uses ?? ''))) {
    return <EnglishProject block={b} country={country} nodeId={nodeId} />;
  }
  if (ENGLISH.includes(block.sim) || (block.sim === 'email-sim' && b.mode === 'write')) return <EnglishPractice block={b} country={country} nodeId={nodeId} />;
  // AI for everyday life: the practice AI and its project.
  if (block.sim === 'project' && (b.steps ?? []).some((s: { uses?: string }) => s.uses === 'ai-chat-sim')) {
    return <AiProject instructions={b.instructions} steps={b.steps} choices={b.choices} success={b.success} nodeId={nodeId} />;
  }
  if (block.sim === 'form-sim') return <FormBuildSim tasks={b.tasks ?? []} instructions={b.instructions} success={b.success} />;
  if (block.sim === 'sheet-sim') return <DataSheetSim dataset={b.dataset} start={b.start} tasks={b.tasks ?? []} instructions={b.instructions} success={b.success} />;
  if (block.sim === 'ai-chat-sim') return <AiChatSim mode={b.mode} start={b.start} tasks={b.tasks ?? []} cards={b.cards} labels={b.labels} instructions={b.instructions} success={b.success} nodeId={nodeId} />;
  if (block.sim === 'phone-sim') return <PhoneSim mode={b.mode} start={b.start} tasks={b.tasks ?? []} country={country} instructions={b.instructions} success={b.success} />;
  if (block.sim === 'money-sim') return <MoneySim mode={b.mode} start={b.start} tasks={b.tasks ?? []} messages={b.messages} country={country} instructions={b.instructions} success={b.success} />;
  if (WORKSPACE.has(block.sim) || (block.sim === 'email-sim' && b.mode === 'inbox') || (block.sim === 'project' && (b.steps ?? []).some((s: { uses?: string }) => s.uses))) {
    return <WorkspaceSim block={b} nodeId={nodeId} />;
  }
  switch (block.sim) {
    case 'label-the-parts':
      return <LabelTheParts instructions={b.instructions} labels={b.labels ?? ['Monitor', 'System unit', 'Keyboard', 'Mouse']} />;
    case 'mouse-practice':
      return <MousePractice instructions={b.instructions} levels={b.levels ?? []} />;
    case 'typing-trainer':
      if (Array.isArray(b.passages)) return <TypingPassages instructions={b.instructions} passages={b.passages} tasks={b.tasks ?? []} nodeId={nodeId} />;
      return <TypingTrainer instructions={b.instructions} levels={b.levels ?? []} then={b.then} nodeId={nodeId} />;
    case 'file-explorer-sim':
      return <FileExplorerSim instructions={b.instructions} mode={b.mode} start={b.start} tasks={b.tasks} />;
    case 'browser-sim':
      return <BrowserSim instructions={b.instructions} start={b.start} tasks={b.tasks} pages={b.pages} searches={b.searches} practice_form={b.practice_form} />;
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
