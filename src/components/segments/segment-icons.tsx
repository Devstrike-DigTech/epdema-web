import {
  Calendar,
  MapPin,
  CircleDollarSign,
  ListChecks,
  Users,
  UserSquare2,
  Sparkles,
  Plane,
  CircleHelp,
  type LucideIcon,
} from 'lucide-react';
import type { SegmentType } from '@/lib/api-types';

const ICONS: Record<string, LucideIcon> = {
  date_time:  Calendar,
  venue:      MapPin,
  budget:     CircleDollarSign,
  agenda:     ListChecks,
  guest_list: Users,
  roles:      UserSquare2,
  theme:      Sparkles,
  travel:     Plane,
};

export function segmentIcon(type: SegmentType): LucideIcon {
  return ICONS[type] ?? CircleHelp;
}
