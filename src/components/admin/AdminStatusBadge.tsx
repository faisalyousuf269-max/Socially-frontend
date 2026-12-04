import { Badge } from '@/components/ui/Badge';

const statusVariants = {
  active: 'success',
  published: 'success',
  resolved: 'success',
  suspended: 'danger',
  removed: 'danger',
  open: 'danger',
  hidden: 'default',
  dismissed: 'default',
  deactivated: 'default',
  reviewing: 'accent',
} as const;

interface AdminStatusBadgeProps {
  status: string;
}

export function AdminStatusBadge({ status }: AdminStatusBadgeProps) {
  const normalized = status.toLowerCase();
  const variant =
    statusVariants[normalized as keyof typeof statusVariants] ?? 'outline';
  const label = normalized.replace(/_/g, ' ');

  return (
    <Badge variant={variant} className="capitalize">
      {label}
    </Badge>
  );
}
