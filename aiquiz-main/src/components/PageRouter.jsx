import React, { Suspense } from 'react';
import { useI18n } from '../i18n';
import HomePage from '../pages/HomePage';

const CommunityPage = React.lazy(() => import('../pages/CommunityPage'));
const CreatePage = React.lazy(() => import('../pages/CreatePage'));
const Dashboard = React.lazy(() => import('../pages/Dashboard'));
const GamePage = React.lazy(() => import('../pages/GamePage'));
const PlayQuizPage = React.lazy(() => import('../pages/PlayQuizPage'));
const QuestionGenerator = React.lazy(() => import('../pages/QuestionGenerator'));
const Login = React.lazy(() => import('../pages/Login'));
const Register = React.lazy(() => import('../pages/Register'));
const ResetPassword = React.lazy(() => import('../pages/ResetPassword'));
const MyProfile = React.lazy(() => import('../pages/MyProfile'));
const UsersPage = React.lazy(() => import('../pages/UsersPage'));
const AdminPage = React.lazy(() => import('../pages/AdminPage'));
const CalendarPage = React.lazy(() => import('../pages/CalendarPage'));
const PaymentPage = React.lazy(() => import('../pages/PaymentPage'));
const SettingsPage = React.lazy(() => import('../pages/SettingsPage'));
const HelpPage = React.lazy(() => import('../pages/HelpPage'));
const SpeakingPractice = React.lazy(() => import('../pages/SpeakingPractice'));

const pageComponents = {
  home: HomePage,
  community: CommunityPage,
  create: CreatePage,
  dashboard: Dashboard,
  game: GamePage,
  play: PlayQuizPage,
  ai: QuestionGenerator,
  login: Login,
  register: Register,
  'reset-password': ResetPassword,
  profile: MyProfile,
  search: UsersPage,
  dev: AdminPage,
  todolist: CalendarPage,
  payment: PaymentPage,
  settings: SettingsPage,
  help: HelpPage,
  speaking: SpeakingPractice,
};

const PageLoadingFallback = () => {
  const { t } = useI18n();
  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <div className="spinner-border text-primary" role="status" aria-label={t('Loading')} />
    </div>
  );
};

const AuthRequiredPage = ({ children, isAuthenticated, goToPage }) => {
  const { t } = useI18n();
  if (isAuthenticated) {
    return children;
  }
  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <h2>{t('LoginRequiredTitle')}</h2>
      <p>{t('LoginRequiredDesc')}</p>
      <button className="btn btn-primary" onClick={() => goToPage('login')}>{t('Login')}</button>
    </div>
  );
};

const PageRouter = (props) => {
  const { currentPage, isAuthenticated, goToPage } = props;

  const PageComponent = pageComponents[currentPage];

  if (!PageComponent) {
    // Fallback for unknown pages
    return <HomePage {...props} />;
  }

  const isAuthRequired = [
    'create', 'game', 'play', 'ai', 'profile', 'dashboard', 
    'todolist', 'payment', 'search', 'results', 'dev', 'settings', 'help', 'speaking'
  ].includes(currentPage);

  if (isAuthRequired) {
    return (
      <Suspense fallback={<PageLoadingFallback />}>
        <AuthRequiredPage isAuthenticated={isAuthenticated} goToPage={goToPage}>
          <PageComponent {...props} />
        </AuthRequiredPage>
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <PageComponent {...props} />
    </Suspense>
  );
};

export default PageRouter;
