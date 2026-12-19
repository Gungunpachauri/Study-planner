import {
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Calculator,
  ChartColumn,
  Code,
  Cog,
  Dumbbell,
  FlaskConical,
  Globe,
  Heart,
  House,
  Languages,
  Leaf,
  type LucideIcon,
  Music,
  Palette,
  PenLine,
  Puzzle,
  Rocket,
  RotateCcw,
  Server,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  Utensils,
} from 'lucide-react';
import type { Kind, Subject } from '../logic/types';

export const SUBJECT_ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  puzzle: Puzzle,
  bot: Bot,
  brain: Brain,
  code: Code,
  server: Server,
  chart: ChartColumn,
  cog: Cog,
  flask: FlaskConical,
  globe: Globe,
  calc: Calculator,
  palette: Palette,
  lang: Languages,
  leaf: Leaf,
  music: Music,
  rocket: Rocket,
  star: Star,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  heart: Heart,
  home: House,
  food: Utensils,
  bag: ShoppingBag,
  work: Briefcase,
  people: Users,
};

/** A subject's icon on a round candy sticker. */
export function SubjectIcon({ subject, size = 36 }: { subject?: Pick<Subject, 'icon' | 'color'>; size?: number }) {
  const Icon = SUBJECT_ICONS[subject?.icon ?? 'book'] ?? BookOpen;
  return (
    <span className="sicon" style={{ ['--c' as string]: subject?.color ?? '#ff9ec4', width: size, height: size }}>
      <Icon size={Math.round(size * 0.52)} strokeWidth={2.4} />
    </span>
  );
}

export const KIND_ICON: Record<Kind, LucideIcon> = { learn: BookOpen, practice: PenLine, revise: RotateCcw };

const KIND_LABEL: Record<Kind, string> = { learn: 'Learn', practice: 'Practice', revise: 'Revise' };

/** A tiny label for the kind of task: learn, practice or revise. */
export function KindTag({ kind, count }: { kind: Kind; count?: number }) {
  const Icon = KIND_ICON[kind];
  return (
    <span className={`kind kind-${kind}`}>
      <Icon size={12} strokeWidth={2.6} />
      {count != null ? `${count} ${KIND_LABEL[kind].toLowerCase()}` : KIND_LABEL[kind]}
    </span>
  );
}
