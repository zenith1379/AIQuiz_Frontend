import React from 'react';
import QuizBuilder from '../components/QuizBuilder';
import QuizPreview from '../components/QuizPreview';
import CommunityQuestionSubmit from '../components/CommunityQuestionSubmit';
import { useI18n } from '../i18n';

const CreatePage = ({ quizData, setQuizData, setCurrentPage }) => {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = React.useState('create');

  return (
    <div className="create-page">
      <div className="create-header">
        <button 
          className="btn btn-link"
          onClick={() => setCurrentPage('home')}
        >
          <i className="bi bi-chevron-left"></i> {t('Back')}
        </button>
        <h2>{t('CreateActivity')}</h2>
        <div></div>
      </div>

      <div className="create-tabs">
        <button
          className={`tab-button ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          <i className="bi bi-pencil-square"></i>
          {t('Create')}
        </button>
        <button
          className={`tab-button ${activeTab === 'preview' ? 'active' : ''}`}
          onClick={() => setActiveTab('preview')}
        >
          <i className="bi bi-eye"></i>
          {t('Preview')}
        </button>
        <button
          className={`tab-button ${activeTab === 'community' ? 'active' : ''}`}
          onClick={() => setActiveTab('community')}
        >
          <i className="bi bi-people"></i>
          {t('Community')}
        </button>
      </div>

      <div className="create-content">
        {activeTab === 'create' ? (
          <QuizBuilder quizData={quizData} setQuizData={setQuizData} />
        ) : activeTab === 'preview' ? (
          <QuizPreview quizData={quizData} />
        ) : (
          <CommunityQuestionSubmit />
        )}
      </div>
    </div>
  );
};

export default CreatePage;
