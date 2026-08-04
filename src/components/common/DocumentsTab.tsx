import { AttachmentsPanel } from '@/components/common/AttachmentsPanel';

interface DocumentsTabProps {
  entityType: string;
  entityId: string;
}

export function DocumentsTab({ entityType, entityId }: DocumentsTabProps) {
  return <AttachmentsPanel entityType={entityType} entityId={entityId} />;
}
