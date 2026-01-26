import React, { useState } from 'react';
import { useI18n } from '../i18n';
import './HITLFeedback.css';

const PREDEFINED_TAGS = [
  'accurate', 'inaccurate', 'too-easy', 'too-hard', 'good-distractors',
  'poor-distractors', 'grammar-issue', 'ambiguous', 'creative', 'boring'
];

const HITLFeedback = ({ questionId, questionText, onSubmitFeedback, onSkip }) => {
  const { t } = useI18n();
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState([]);
  const [notes, setNotes] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag) 
        : [...prev, tag]
    );
  };

  const addCustomTag = () => {
    const tag = customTag.trim().toLowerCase().replace(/\s+/g, '-');
    if (tag && !selectedTags.includes(tag)) {
      setSelectedTags(prev => [...prev, tag]);
      setCustomTag('');
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onSubmitFeedback({
        questionId,
        rating,
        tags: selectedTags,
        notes: notes.trim(),
        timestamp: new Date().toISOString()
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="hitl-feedback-panel">
      <div className="hitl-header">
        <h4>
          <i className="bi bi-clipboard2-pulse me-2"></i>
          {t('RateQuestion') || 'Rate This Question'}
        </h4>
        <p className="hitl-question-preview">{questionText}</p>
      </div>

      {/* Rating Slider */}
      <div className="hitl-rating-section">
        <label className="hitl-label">
          {t('QualityRating') || 'Quality Rating'}: <strong>{rating}/10</strong>
        </label>
        <div className="hitl-rating-slider">
          <input
            type="range"
            min="1"
            max="10"
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="form-range"
          />
          <div className="rating-labels">
            <span>{t('RatingPoor') || '1 - Poor'}</span>
            <span>{t('RatingAverage') || '5 - Average'}</span>
            <span>{t('RatingExcellent') || '10 - Excellent'}</span>
          </div>
        </div>
      </div>

      {/* Tags Selection */}
      <div className="hitl-tags-section">
        <label className="hitl-label">
          <i className="bi bi-tags me-1"></i>
          {t('SelectTags') || 'Select Tags'}
        </label>
        <div className="hitl-tags-grid">
          {PREDEFINED_TAGS.map(tag => (
            <button
              key={tag}
              type="button"
              className={`hitl-tag ${selectedTags.includes(tag) ? 'selected' : ''}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
        <div className="hitl-custom-tag">
          <input
            type="text"
            className="form-control"
            placeholder={t('AddCustomTag') || 'Add custom tag...'}
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addCustomTag()}
          />
          <button type="button" className="btn btn-outline-secondary" onClick={addCustomTag}>
            <i className="bi bi-plus"></i>
          </button>
        </div>
      </div>

      {/* Notes */}
      <div className="hitl-notes-section">
        <label className="hitl-label">
          <i className="bi bi-pencil-square me-1"></i>
          {t('AdditionalNotes') || 'Additional Notes'}
        </label>
        <textarea
          className="form-control"
          rows={3}
          placeholder={t('NotesPlaceholder') || 'Add notes for improvement suggestions...'}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </div>

      {/* Actions */}
      <div className="hitl-actions">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={onSkip}
          disabled={submitting}
        >
          <i className="bi bi-skip-forward me-1"></i>
          {t('Skip') || 'Skip'}
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? (
            <>
              <span className="spinner-border spinner-border-sm me-1"></span>
              {t('Submitting') || 'Submitting...'}
            </>
          ) : (
            <>
              <i className="bi bi-check2-circle me-1"></i>
              {t('SubmitFeedback') || 'Submit Feedback'}
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default HITLFeedback;
