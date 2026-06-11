import {
  Flame, ShowerHead, Droplets, Landmark, Trash2, Sparkles, Flower2,
  MoveVertical, Snowflake, Lightbulb, Wind, ShieldCheck, Wrench,
  Antenna, ClipboardList, FileQuestion,
} from 'lucide-react';
import type { LucideIcon, LucideProps } from 'lucide-react';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Heizkosten': Flame,
  'Warmwasser': ShowerHead,
  'Wasser/Abwasser': Droplets,
  'Grundsteuer': Landmark,
  'Müllabfuhr': Trash2,
  'Gebäudereinigung': Sparkles,
  'Gartenpflege': Flower2,
  'Aufzug': MoveVertical,
  'Straßenreinigung': Snowflake,
  'Beleuchtung (Allgemeinflächen)': Lightbulb,
  'Schornsteinfeger': Wind,
  'Versicherungen': ShieldCheck,
  'Hausmeister': Wrench,
  'Gemeinschaftsantenne/Kabel': Antenna,
  'Sonstige Betriebskosten': ClipboardList,
};

type Props = LucideProps & { category: string };

export function CategoryIcon({ category, ...iconProps }: Props) {
  const Icon = CATEGORY_ICONS[category] ?? FileQuestion;
  return <Icon {...iconProps} />;
}
