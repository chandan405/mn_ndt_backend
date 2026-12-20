import { SetMetadata } from '@nestjs/common';

export const AUDIT_METADATA_KEY = 'auditMetadata';

export interface AuditMetadata {
  action: string;
  resource: string;
}

export const AuditAction = (action: string, resource: string) =>
  SetMetadata(AUDIT_METADATA_KEY, { action, resource } satisfies AuditMetadata);
