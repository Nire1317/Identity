import {
  BarChart3,
  FileText,
  FolderGit2,
  Layers,
  Mail,
  Minus,
  Share2,
  Sparkles,
  User,
  type LucideIcon,
} from 'lucide-react';

/** Section metadata stores an icon name so shared packages stay UI-framework agnostic. */
const ICONS: Record<string, LucideIcon> = {
  BarChart3,
  FileText,
  FolderGit2,
  Layers,
  Mail,
  Minus,
  Share2,
  Sparkles,
  User,
};

export function sectionIcon(name: string): LucideIcon {
  return ICONS[name] ?? Layers;
}
