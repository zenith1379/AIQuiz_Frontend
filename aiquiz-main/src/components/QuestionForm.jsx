import React, { useState } from 'react';
import { useI18n } from '../i18n';

const QuestionForm = ({ onAdd, onCancel, initialData }) => {
  const [questionType, setQuestionType] = useState(initialData?.type || 'single');
  const [questionText, setQuestionText] = useState(initialData?.text || '');
  const [options, setOptions] = useState(
    initialData?.options || initialData?.choices || [
      { text: '', isCorrect: true },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ]
  );
  const [matchingPairs, setMatchingPairs] = useState(
    initialData?.matchingPairs || [
      { term: '', definition: '' },
      { term: '', definition: '' },
      { term: '', definition: '' },
      { term: '', definition: '' }
    ]
  );
  const [fillBlankAnswer, setFillBlankAnswer] = useState(initialData?.fillBlankAnswer || '');

  const handleQuestionTextChange = (e) => {
    setQuestionText(e.target.value);
  };

  const handleOptionChange = (index, field, value) => {
    let newOptions = [...options];
    if (field === 'text') {
      newOptions[index].text = value;
    } else if (field === 'isCorrect') {
      if (questionType === 'multiple') {
        newOptions[index].isCorrect = value;
      } else {
        newOptions = newOptions.map((opt, i) => ({
          ...opt,
          isCorrect: i === index ? value : false
        }));
      }
    }
    setOptions(newOptions);
  };

  const addOption = () => {
    setOptions([...options, { text: '', isCorrect: false }]);
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const { t } = useI18n();
  const [image, setImage] = useState(null);
  const [audio, setAudio] = useState(null);

  const handleSubmit = () => {
    if (!questionText.trim()) {
      alert(t('PleaseEnterQuestion') || 'Please enter question');
      return;
    }

    // Validate based on question type
    if (questionType === 'fillblank') {
      if (!fillBlankAnswer.trim()) {
        alert(t('FillBlankCorrectAnswerRequired') || 'Please enter the correct answer for fill in the blank');
        return;
      }
      const filledOptions = options.filter(opt => opt.text.trim());
      if (filledOptions.length < 2) {
        alert(t('AtLeastTwoAnswerOptions') || 'Please provide at least 2 answer options');
        return;
      }
    } else if (questionType === 'matching') {
      const filledPairs = matchingPairs.filter(pair => pair.term.trim() && pair.definition.trim());
      if (filledPairs.length < 3) {
        alert(t('AtLeastThreeMatchingPairs') || 'Please provide at least 3 matching pairs');
        return;
      }
    } else {
      // Multiple or Single choice
      const filledOptions = options.filter(opt => opt.text.trim());
      if (filledOptions.length < 2) {
        alert(t('PleaseEnterTwoAnswers') || 'Please enter at least 2 answers');
        return;
      }

      if (!filledOptions.some(opt => opt.isCorrect)) {
        alert(t('PleaseSelectCorrect') || 'Please select at least 1 correct answer');
        return;
      }
    }

    const questionData = {
      text: questionText,
      type: questionType,
      image,
      audio
    };

    if (questionType === 'fillblank') {
      questionData.options = options.filter(opt => opt.text.trim());
      questionData.correctAnswer = fillBlankAnswer;
    } else if (questionType === 'matching') {
      questionData.matchingPairs = matchingPairs.filter(pair => pair.term.trim() && pair.definition.trim());
    } else {
      questionData.options = options.filter(opt => opt.text.trim());
    }

    onAdd(questionData);

    // Reset form
    setQuestionText('');
    setOptions([
      { text: '', isCorrect: true },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false },
      { text: '', isCorrect: false }
    ]);
    setMatchingPairs([
      { term: '', definition: '' },
      { term: '', definition: '' },
      { term: '', definition: '' },
      { term: '', definition: '' }
    ]);
    setFillBlankAnswer('');
  };

  return (
    <div className="question-form">
      <div className="form-title">
        <i className="bi bi-plus-circle"></i>
        {initialData ? (t('EditQuestion') || 'Edit Question') : (t('AddNewQuestion') || 'Add New Question')}
      </div>

      <div className="form-group">
        <label className="form-label">{t('QuestionType') || 'Question Type'}</label>
        <div className="question-type-group">
          <div className="type-option">
            <input
              type="radio"
              id="type-single"
              name="questionType"
              value="single"
              checked={questionType === 'single'}
              onChange={(e) => setQuestionType(e.target.value)}
            />
            <label htmlFor="type-single">
              <i className="bi bi-check-circle me-2"></i>
              Single Choice
            </label>
          </div>
          <div className="type-option">
            <input
              type="radio"
              id="type-multiple"
              name="questionType"
              value="multiple"
              checked={questionType === 'multiple'}
              onChange={(e) => setQuestionType(e.target.value)}
            />
            <label htmlFor="type-multiple">
              <i className="bi bi-collection me-2"></i>
              Multiple Answers
            </label>
          </div>
          <div className="type-option">
            <input
              type="radio"
              id="type-fillblank"
              name="questionType"
              value="fillblank"
              checked={questionType === 'fillblank'}
              onChange={(e) => setQuestionType(e.target.value)}
            />
            <label htmlFor="type-fillblank">
              <i className="bi bi-input-cursor-text me-2"></i>
              Fill in the Blank
            </label>
          </div>
          <div className="type-option">
            <input
              type="radio"
              id="type-matching"
              name="questionType"
              value="matching"
              checked={questionType === 'matching'}
              onChange={(e) => setQuestionType(e.target.value)}
            />
            <label htmlFor="type-matching">
              <i className="bi bi-arrows-angle-expand me-2"></i>
              Matching
            </label>
          </div>
        </div>
      </div>

      <div className="form-group">
        <label className="form-label">{t('QuestionContent') || 'Question Content'}</label>
        <textarea
          placeholder={t('EnterYourQuestion') || 'Enter your question...'}
          value={questionText}
          onChange={handleQuestionTextChange}
          className="form-control"
          style={{ minHeight: '100px' }}
        ></textarea>
      </div>

      <div className="media-upload-section">
        <p className="section-hint">
          <i className="bi bi-info-circle"></i>
          {t('AttachMedia') || 'Attach media (optional)'}
        </p>
        <div className="media-upload-grid">
          <div className="upload-box">
            <label className="upload-label">
              <i className="bi bi-image"></i>
              <span>{t('Image') || 'Image'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => setImage(reader.result);
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
            {image && (
              <div className="preview-box">
                <img src={image} alt="Preview" />
                <button type="button" onClick={() => setImage(null)} className="remove-btn">
                  <i className="bi bi-x-circle"></i>
                </button>
              </div>
            )}
          </div>

          <div className="upload-box">
            <label className="upload-label">
              <i className="bi bi-music-note-beamed"></i>
              <span>{t('Audio') || 'Audio'}</span>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const file = e.target.files[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => setAudio(reader.result);
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </label>
            {audio && (
              <div className="preview-box audio-preview">
                <audio controls src={audio} />
                <button type="button" onClick={() => setAudio(null)} className="remove-btn">
                  <i className="bi bi-x-circle"></i>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Answer Options - Different UI based on question type */}
      {questionType === 'matching' ? (
        <div className="form-group">
          <label className="form-label">
            <i className="bi bi-arrows-angle-expand me-2"></i>
            Matching Pairs
          </label>
          <p className="hint-text">Create pairs of terms and their definitions</p>
          
          <div className="matching-pairs-container">
            <div className="matching-header">
              <span>Terms</span>
              <span>Definitions</span>
            </div>
            {matchingPairs.map((pair, index) => (
              <div key={index} className="matching-pair-row">
                <div className="matching-term">
                  <input
                    type="text"
                    placeholder={`Term ${index + 1}`}
                    value={pair.term}
                    onChange={(e) => {
                      const newPairs = [...matchingPairs];
                      newPairs[index].term = e.target.value;
                      setMatchingPairs(newPairs);
                    }}
                    className="form-control"
                  />
                </div>
                <i className="bi bi-arrow-left-right"></i>
                <div className="matching-definition">
                  <input
                    type="text"
                    placeholder={`Definition ${index + 1}`}
                    value={pair.definition}
                    onChange={(e) => {
                      const newPairs = [...matchingPairs];
                      newPairs[index].definition = e.target.value;
                      setMatchingPairs(newPairs);
                    }}
                    className="form-control"
                  />
                </div>
                {matchingPairs.length > 3 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setMatchingPairs(matchingPairs.filter((_, i) => i !== index))}
                  >
                    <i className="bi bi-trash-fill"></i>
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setMatchingPairs([...matchingPairs, { term: '', definition: '' }])}
            style={{ marginTop: '1rem' }}
          >
            <i className="bi bi-plus-lg"></i>
            {t('AddPair') || 'Add Pair'}
          </button>
        </div>
      ) : questionType === 'fillblank' ? (
        <div className="form-group">
          <label className="form-label">
            <i className="bi bi-input-cursor-text me-2"></i>
            {t('FillBlankOptionsTitle') || 'Fill in the Blank Options'}
          </label>
          <p className="hint-text">{t('FillBlankHint') || 'Use _____ in your question text to indicate the blank. Provide answer options below:'}</p>
          
          <div className="fillblank-correct-answer">
            <label className="form-label-small">{t('CorrectAnswerLabel') || 'Correct Answer'}:</label>
            <input
              type="text"
              placeholder={t('CorrectAnswerPlaceholder') || 'Enter the correct answer'}
              value={fillBlankAnswer}
              onChange={(e) => setFillBlankAnswer(e.target.value)}
              className="form-control"
              style={{ marginBottom: '1rem', border: '2px solid #10b981', backgroundColor: '#f0fdf4' }}
            />
          </div>

          <label className="form-label-small">{t('OtherOptionsLabel') || 'Other Options (distractors):'}</label>
          <div className="options-container">
            {options.map((option, index) => (
              <div key={index} className="option-input-group">
                <input
                  type="text"
                  placeholder={`${t('OptionPlaceholder') || 'Option'} ${index + 1}`}
                  value={option.text}
                  onChange={(e) => handleOptionChange(index, 'text', e.target.value)}
                  className="form-control"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeOption(index)}
                  >
                    <i className="bi bi-trash-fill"></i>
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={addOption}
            style={{ marginTop: '1rem' }}
          >
            <i className="bi bi-plus-lg"></i>
            Add Option
          </button>
        </div>
      ) : (
        <div className="form-group">
          <label className="form-label">
            <i className="bi bi-list-check me-2"></i>
            {t('Answers') || 'Answers'}
          </label>

          <div className="options-container">
            {options.map((option, index) => (
              <div key={index} className="option-input-group">
                <input
                  type="text"
                  placeholder={`${t('Answer') || 'Answer'} ${index + 1}`}
                  value={option.text}
                  onChange={(e) => handleOptionChange(index, 'text', e.target.value)}
                  className="form-control"
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: 0, whiteSpace: 'nowrap' }}>
                  <input
                    type={questionType === 'multiple' ? 'checkbox' : 'radio'}
                    name={questionType === 'single' ? 'correct-answer' : ''}
                    checked={option.isCorrect}
                    onChange={(e) => handleOptionChange(index, 'isCorrect', e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '0.85rem' }}>
                    {option.isCorrect ? (t('Correct') || '✓ Correct') : (t('Incorrect') || 'Incorrect')}
                  </span>
                </label>
                {options.length > 2 && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => removeOption(index)}
                  >
                    <i className="bi bi-trash-fill"></i>
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-outline"
            onClick={addOption}
            style={{ marginTop: '1rem' }}
          >
            <i className="bi bi-plus-lg"></i>
            {t('AddAnswer') || 'Add Answer'}
          </button>
        </div>
      )}

      <div className="form-actions">
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={handleSubmit}
        >
          <i className="bi bi-check-circle"></i>
          {initialData ? (t('Update') || 'Update') : (t('AddQuestion') || 'Add Question')}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-lg"
          onClick={onCancel}
        >
          <i className="bi bi-x-circle"></i>
          {t('Cancel') || 'Cancel'}
        </button>
      </div>
    </div>
  );
};

export default QuestionForm;
