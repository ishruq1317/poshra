import { ScanText } from 'lucide-react';
import { Link } from 'react-router';
import { useApp } from '@/app/store';
import { btn, EmptyState, PageHeader } from '@/ui/kit';

export function NotFound() {
  const { t } = useApp();
  return (
    <>
      <PageHeader title={t('notFound.title')} />
      <EmptyState
        icon={ScanText}
        title={t('notFound.title')}
        body={t('notFound.body')}
        action={
          <Link to="/" className={btn('primary')}>
            {t('notFound.home')}
          </Link>
        }
      />
    </>
  );
}
