import { Compass } from 'lucide-react';
import { LinkButton } from '@/components/ui/Button';
import { PageHeader } from '@/components/layout/PageHeader';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="sr-only">
        <PageHeader title="Page not found" />
      </div>
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface-muted text-fg-muted">
        <Compass className="h-6 w-6" aria-hidden />
      </span>
      <p className="mt-4 text-sm font-medium text-primary">404</p>
      <h2 className="mt-1 text-2xl font-semibold text-fg">Page not found</h2>
      <p className="mt-2 max-w-md text-sm text-fg-muted">The page you're looking for doesn't exist or has been moved.</p>
      <LinkButton to="/dashboard" className="mt-6">
        Back to dashboard
      </LinkButton>
    </div>
  );
}

/** Inline "entity not found" used by detail pages for invalid IDs. */
export function EntityNotFound({ entity, id, backTo, backLabel }: { entity: string; id?: string; backTo: string; backLabel: string }) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted text-fg-muted">
        <Compass className="h-5 w-5" aria-hidden />
      </span>
      <h2 className="mt-3 text-lg font-semibold text-fg">{entity} not found</h2>
      <p className="mt-1 text-sm text-fg-muted">
        No {entity.toLowerCase()} matches <code className="font-mono">{id}</code>. It may have been deleted.
      </p>
      <LinkButton to={backTo} variant="outline" className="mt-5">
        {backLabel}
      </LinkButton>
    </div>
  );
}
