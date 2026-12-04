'use client';

import { CodeArea } from '@/components/code/CodeArea';

/** The learner's files in the code editor, read only, with the page they make. */
export function ProjectFiles({ title, files }: { title: string; files: Record<string, string> }) {
  return (
    <div className="h-[calc(100dvh-14rem)] min-h-[34rem]">
      <CodeArea title={title} files={files} onFiles={() => {}} readonly widths={[360, 1024]} zipName="project.zip" fill />
    </div>
  );
}
