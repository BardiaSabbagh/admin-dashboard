import { Bell, Database, Palette, Shield, Store, UserCircle } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { ErrorState, Skeleton } from '@/components/feedback/States';
import { useUrlState } from '@/hooks/useUrlState';
import { useSettings } from '@/features/settings/hooks/useSettings';
import {
  AppearanceSettings,
  DemoDataSettings,
  GeneralSettingsForm,
  NotificationSettingsForm,
  ProfileSettingsForm,
  SecuritySettings,
} from '@/features/settings/components/SettingsSections';
import { cn } from '@/utils/cn';

const TABS = [
  { id: 'general', label: 'General', icon: Store },
  { id: 'profile', label: 'Profile', icon: UserCircle },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'data', label: 'Demo data', icon: Database },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function SettingsPage() {
  const [state, setState] = useUrlState({ tab: 'general' });
  const tab = (TABS.some((t) => t.id === state.tab) ? state.tab : 'general') as TabId;
  const { data: settings, isLoading, isError, error, refetch } = useSettings();

  const needsSettings = tab === 'general' || tab === 'notifications';

  return (
    <>
      <PageHeader title="Settings" description="Manage your store, profile and preferences." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Settings' }]} />
      <div className="flex flex-col gap-6 lg:flex-row">
        <nav aria-label="Settings sections" className="lg:w-56 lg:shrink-0">
          <ul role="tablist" aria-orientation="vertical" className="scrollbar-thin flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {TABS.map(({ id, label, icon: Icon }) => (
              <li key={id} role="presentation">
                <button
                  type="button"
                  role="tab"
                  id={`tab-${id}`}
                  aria-selected={tab === id}
                  aria-controls={`panel-${id}`}
                  onClick={() => setState({ tab: id })}
                  className={cn(
                    'flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    tab === id ? 'bg-primary-soft/70 text-primary-fg' : 'text-fg-muted hover:bg-surface-muted hover:text-fg',
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="min-w-0 flex-1 lg:max-w-3xl">
          {needsSettings && isLoading ? (
            <Skeleton className="h-96" />
          ) : needsSettings && (isError || !settings) ? (
            <div className="card">
              <ErrorState error={error} onRetry={() => refetch()} />
            </div>
          ) : (
            <>
              {tab === 'general' && settings && <GeneralSettingsForm settings={settings} />}
              {tab === 'profile' && <ProfileSettingsForm />}
              {tab === 'notifications' && settings && <NotificationSettingsForm settings={settings} />}
              {tab === 'appearance' && <AppearanceSettings />}
              {tab === 'security' && <SecuritySettings />}
              {tab === 'data' && <DemoDataSettings />}
            </>
          )}
        </div>
      </div>
    </>
  );
}
