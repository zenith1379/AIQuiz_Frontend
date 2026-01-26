import React, { useState } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import './CommunityQuestionSubmit.css';

const CommunityQuestionSubmit = ({ onSubmitSuccess }) => {
  const { t } = useI18n();
  const { user } = useAuth();
  const [question, setQuestion] = useState({
    text: '',
    type: 'single',
    choices: [
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ],
    category: '',
    difficulty: 'medium',
    tags: []
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [customTag, setCustomTag] = useState('');

  const CATEGORIES = [
    'Mathematics', 'Science', 'History', 'Geography', 'Literature',
    'Technology', 'Languages', 'Arts', 'Sports', 'General Knowledge'
  ];

  const handleChoiceChange = (index, field, value) => {
    setQuestion(prev => ({
      ...prev,
      choices: prev.choices.map((c, i) => 
        i === index ? { ...c, [field]: value } : c
      )
    }));
  };

  const setCorrectChoice = (index) => {
    setQuestion(prev => ({
      ...prev,
      choices: prev.choices.map((c, i) => ({
        ...c,
        isCorrect: question.type === 'multiple' 
          ? (i === index ? !c.isCorrect : c.isCorrect)
          : i === index
      }))
    }));
  };

  const addTag = () => {
    const tag = customTag.trim().toLowerCase();
    if (tag && !question.tags.includes(tag)) {
      setQuestion(prev => ({ ...prev, tags: [...prev.tags, tag] }));
      setCustomTag('');
    }
  };

  const removeTag = (tag) => {
    setQuestion(prev => ({ 
      ...prev, 
      tags: prev.tags.filter(t => t !== tag) 
    }));
  };

  const validateQuestion = () => {
    if (!question.text.trim()) {
      setError(t('QuestionTextRequired') || 'Question text is required');
      return false;
    }
    if (!question.category) {
      setError(t('CategoryRequired') || 'Please select a category');
      return false;
    }
    const validChoices = question.choices.filter(c => c.text.trim());
    if (validChoices.length < 2) {
      setError(t('MinTwoChoices') || 'At least 2 choices are required');
      return false;
    }
    if (!question.choices.some(c => c.isCorrect)) {
      setError(t('MarkCorrectAnswer') || 'Please mark at least one correct answer');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    setError('');
    if (!validateQuestion()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...question,
        submittedBy: user?.user_id || user?.id,
        submittedAt: new Date().toISOString(),
        status: 'pending' // Will go to moderation queue
      };

      const result = await api.submitCommunityQuestion(payload);
      
      if (result.error) {
        throw new Error(result.error);
      }

      setSuccess(true);
      setQuestion({
        text: '',
        type: 'single',
        choices: [
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false },
          { text: '', isCorrect: false }
        ],
        category: '',
        difficulty: 'medium',
        tags: []
      });

      if (onSubmitSuccess) {
        onSubmitSuccess(result);
      }

      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message || t('SubmissionFailed') || 'Failed to submit question');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="community-submit-panel">
      <div className="submit-header">
        <h4>
          <i className="bi bi-send-plus me-2"></i>
          {t('SubmitToLibrary') || 'Submit Question to Community Library'}
        </h4>
        <p className="submit-subtitle">
          {t('SubmitDesc') || 'Your question will be reviewed by moderators before publishing'}
        </p>
      </div>

      {success && (
        <div className="alert alert-success">
          <i className="bi bi-check-circle me-2"></i>
          {t('QuestionSubmitted') || 'Question submitted successfully! It will be reviewed shortly.'}
        </div>
      )}

      {/* Question Text */}
      <div className="form-group">
        <label className="form-label">
          <i className="bi bi-question-circle me-1"></i>
          {t('QuestionText') || 'Question Text'} *
        </label>
        <textarea
          className="form-control"
          rows={3}
          value={question.text}
          onChange={(e) => setQuestion(prev => ({ ...prev, text: e.target.value }))}
          placeholder={t('EnterQuestion') || 'Enter your question here...'}
        />
      </div>

      {/* Category and Difficulty */}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">
            <i className="bi bi-folder me-1"></i>
            {t('Category') || 'Category'} *
          </label>
          <select
            className="form-select"
            value={question.category}
            onChange={(e) => setQuestion(prev => ({ ...prev, category: e.target.value }))}
          >
            <option value="">{t('SelectCategory') || 'Select category...'}</option>
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">
            <i className="bi bi-speedometer2 me-1"></i>
            {t('Difficulty') || 'Difficulty'}
          </label>
          <select
            className="form-select"
            value={question.difficulty}
            onChange={(e) => setQuestion(prev => ({ ...prev, difficulty: e.target.value }))}
          >
            <option value="easy">{t('Easy') || 'Easy'}</option>
            <option value="medium">{t('Medium') || 'Medium'}</option>
            <option value="hard">{t('Hard') || 'Hard'}</option>
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">
            <i className="bi bi-ui-radios me-1"></i>
            {t('QuestionType') || 'Type'}
          </label>
          <select
            className="form-select"
            value={question.type}
            onChange={(e) => setQuestion(prev => ({ ...prev, type: e.target.value }))}
          >
            <option value="single">{t('SingleChoice') || 'Single Choice'}</option>
            <option value="multiple">{t('MultipleChoice') || 'Multiple Choice'}</option>
          </select>
        </div>
      </div>

      {/* Answer Choices */}
      <div className="form-group">
        <label className="form-label">
          <i className="bi bi-list-check me-1"></i>
          {t('AnswerChoices') || 'Answer Choices'} *
        </label>
        <div className="choices-list">
          {question.choices.map((choice, idx) => (
            <div key={idx} className="choice-row">
              <input
                type={question.type === 'multiple' ? 'checkbox' : 'radio'}
                name="correctChoice"
                checked={choice.isCorrect}
                onChange={() => setCorrectChoice(idx)}
                className="choice-checkbox"
              />
              <input
                type="text"
                className="form-control"
                value={choice.text}
                onChange={(e) => handleChoiceChange(idx, 'text', e.target.value)}
                placeholder={`${t('Choice') || 'Choice'} ${idx + 1}`}
              />
            </div>
          ))}
        </div>
        <small className="form-text">
          {question.type === 'multiple' 
            ? t('SelectMultipleCorrect') || 'Check all correct answers'
            : t('SelectOneCorrect') || 'Select the correct answer'}
        </small>
      </div>

      {/* Tags */}
      <div className="form-group">
        <label className="form-label">
          <i className="bi bi-tags me-1"></i>
          {t('Tags') || 'Tags'} ({t('Optional') || 'Optional'})
        </label>
        <div className="tags-input-row">
          <input
            type="text"
            className="form-control"
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
            placeholder={t('AddTag') || 'Add a tag...'}
          />
          <button type="button" className="btn btn-outline-secondary" onClick={addTag}>
            <i className="bi bi-plus"></i>
          </button>
        </div>
        {question.tags.length > 0 && (
          <div className="tags-list">
            {question.tags.map(tag => (
              <span key={tag} className="tag-chip">
                {tag}
                <button type="button" onClick={() => removeTag(tag)}>
                  <i className="bi bi-x"></i>
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div className="alert alert-danger">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      {/* Submit Button */}
      <button
        type="button"
        className="btn btn-primary btn-submit"
        onClick={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <>
            <span className="spinner-border spinner-border-sm me-2"></span>
            {t('Submitting') || 'Submitting...'}
          </>
        ) : (
          <>
            <i className="bi bi-send me-2"></i>
            {t('SubmitForReview') || 'Submit for Review'}
          </>
        )}
      </button>
    </div>
  );
};

export default CommunityQuestionSubmit;
