import { Button } from '@/components/Button';
import { useNavigate, useRouteError } from 'react-router-dom';

import './styles.scss';

import { useTranslation } from '@/hooks';

const NotFoundPage = () => {
  let routeError: unknown;

  try {
    routeError = useRouteError();
  } catch {
    routeError = null;
  }

  const error = routeError instanceof Error ? routeError : null;
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="not-found-page__wrapper">
      <h2 className="not-found-page__title">{t('NotFoundPage.title')} �Y~�</h2>
      <p className="not-found-page__subtitle">
        {error?.message ? error.message : t('NotFoundPage.subtitle')}
      </p>

      <Button
        label={t('NotFoundPage.backToHome')}
        variant="contained"
        scheme="square"
        color="default"
        size="md"
        onClick={() => navigate('/')}
      />
    </div>
  );
};

NotFoundPage.displayName = 'NotFoundPage';

export default NotFoundPage;
