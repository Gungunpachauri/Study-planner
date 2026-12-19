import { BrickWall, CircleCheck, Lightbulb } from 'lucide-react';
import type { ProblemStatus } from '../../logic/types';

const STATUS_ICON = { solved: CircleCheck, hint: Lightbulb, unsolved: BrickWall };

export function StatusIcon({ status }: { status: ProblemStatus }) {
  const Icon = STATUS_ICON[status];
  return <Icon size={14} strokeWidth={2.5} className={`st-${status}`} />;
}
