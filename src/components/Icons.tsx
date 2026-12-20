import {
  BarChart3,
  BookOpen,
  Calendar,
  Clock,
  Database,
  Grid2x2,
  Heart,
  Home,
  MessageSquare,
  PenLine,
  Trash2,
} from 'lucide-react';
import type { NavToolDef } from '../lib/constants';

export function ToolIcon({
  name,
  className = 'w-[18px] h-[18px]',
}: {
  name: NavToolDef['icon'];
  className?: string;
}) {
  const props = { className, strokeWidth: 1.8, 'aria-hidden': true as const };
  switch (name) {
    case 'home':
      return <Home {...props} />;
    case 'grid':
      return <Grid2x2 {...props} />;
    case 'chat':
      return <MessageSquare {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'heart':
      return <Heart {...props} />;
    case 'pen':
      return <PenLine {...props} />;
    case 'trash':
      return <Trash2 {...props} />;
    case 'calendar':
      return <Calendar {...props} />;
    case 'book':
      return <BookOpen {...props} />;
    case 'chart':
      return <BarChart3 {...props} />;
    case 'database':
      return <Database {...props} />;
  }
}
