import React, { useState } from 'react';

const QuizPreview = ({ quizData }) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});

  if (!quizData.title || quizData.questions.length === 0) {
    return (
      <div className="empty-state" style={{ marginTop: '2rem', marginBottom: '2rem' }}>
        <i className="bi bi-exclamation-circle"></i>
        <p>Vui lòng tạo tiêu đề và ít nhất một câu hỏi để xem trước</p>
      </div>
    );
  }

  const question = quizData.questions[currentQuestion];
  const questionOptions = question.options || question.choices || [];
  const progress = ((currentQuestion + 1) / quizData.questions.length) * 100;

  const handleMatchingInput = (termIndex, value) => {
    setAnswers({
      ...answers,
      [currentQuestion]: {
        ...(answers[currentQuestion] || {}),
        [termIndex]: value
      }
    });
  };

  const handleAnswer = (optionIndex) => {
    if (question.type === 'multiple') {
      const currentAnswers = answers[currentQuestion] || [];
      if (currentAnswers.includes(optionIndex)) {
        setAnswers({
          ...answers,
          [currentQuestion]: currentAnswers.filter(i => i !== optionIndex)
        });
      } else {
        setAnswers({
          ...answers,
          [currentQuestion]: [...currentAnswers, optionIndex]
        });
      }
    } else {
      setAnswers({
        ...answers,
        [currentQuestion]: [optionIndex]
      });
    }
  };

  const goToNext = () => {
    if (currentQuestion < quizData.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const goToPrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const calculateScore = () => {
    let score = 0;
    quizData.questions.forEach((q, qIndex) => {
      if (q.type === 'matching') {
        const userAnswers = answers[qIndex] || {};
        const pairs = q.matchingPairs || [];
        const isCorrect = pairs.every((pair, idx) => {
          const expected = (userAnswers[idx] || '').trim().toLowerCase();
          const actual = (pair.definition || '').trim().toLowerCase();
          return expected && expected === actual;
        });
        if (isCorrect) score++;
        return;
      }

      const userAnswers = answers[qIndex] || [];
      const qOptions = q.options || q.choices || [];
      const correctAnswers = qOptions
        .map((opt, optIdx) => opt.isCorrect ? optIdx : null)
        .filter(idx => idx !== null);

      if (JSON.stringify(userAnswers.sort((a, b) => a - b)) === 
          JSON.stringify(correctAnswers.sort((a, b) => a - b))) {
        score++;
      }
    });
    return score;
  };

  const allQuestionsAnswered = Object.keys(answers).length === quizData.questions.length;

  return (
    <div className="quiz-preview">
      <div className="quiz-header-preview">
        <div className="quiz-title-preview">{quizData.title}</div>
        {quizData.description && (
          <p className="quiz-description-preview">{quizData.description}</p>
        )}
      </div>

      {/* Progress */}
      <div className="progress-container">
        <div className="progress-info">
          <span>Câu {currentQuestion + 1} / {quizData.questions.length}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className="progress-bar-container">
          <div className="progress-bar" style={{ width: `${progress}%` }}></div>
        </div>
      </div>

      <div className="question-preview">
        <div className="question-preview-header">
          <div className="question-number-preview">{currentQuestion + 1}</div>
          <div>
            <div className="question-text-preview">{question.text}</div>
            <span className={`question-type-chip question-type-${question.type || 'single'}`}>
              {question.type === 'matching'
                ? 'Matching'
                : question.type === 'fillblank'
                  ? 'Fill in the Blank'
                  : question.type === 'multiple'
                    ? 'Multiple Answers'
                    : 'Single Choice'}
            </span>
          </div>
        </div>

        {/* Different UI based on question type */}
        {question.type === 'matching' ? (
          <div className="matching-preview">
            <div className="matching-columns">
              <div className="matching-col">
                <h4>Terms</h4>
                {question.matchingPairs?.map((pair, idx) => (
                  <div key={idx} className="matching-item term">
                    <span className="item-number">{String.fromCharCode(65 + idx)}</span>
                    <span>{pair.term}</span>
                  </div>
                ))}
              </div>
              <div className="matching-col">
                <h4>Your Answers</h4>
                {question.matchingPairs?.map((pair, idx) => (
                  <div key={idx} className="matching-item definition-input">
                    <span className="item-number">{idx + 1}</span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Enter matching definition"
                      value={(answers[currentQuestion] || {})[idx] || ''}
                      onChange={(e) => handleMatchingInput(idx, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            </div>
            <p className="hint-text" style={{ marginTop: '1rem', textAlign: 'center' }}>
              <i className="bi bi-info-circle"></i> Match each term with its correct definition
            </p>
          </div>
        ) : question.type === 'fillblank' ? (
          <div className="fillblank-preview">
            <div className="fillblank-hint">
              <i className="bi bi-lightbulb"></i>
              Select the correct word to fill in the blank
            </div>
            <div className="options-preview">
              {questionOptions.map((option, optIdx) => (
                <label 
                  key={optIdx}
                  className={`option-preview ${(answers[currentQuestion] || []).includes(optIdx) ? 'selected' : ''}`}
                  onClick={() => handleAnswer(optIdx)}
                >
                  <input
                    type="radio"
                    name={`question-${currentQuestion}`}
                    checked={(answers[currentQuestion] || []).includes(optIdx)}
                    onChange={() => {}}
                  />
                  <span>{option.text}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="options-preview">
            {questionOptions.map((option, optIdx) => (
              <label 
                key={optIdx}
                className={`option-preview ${(answers[currentQuestion] || []).includes(optIdx) ? 'selected' : ''}`}
                onClick={() => handleAnswer(optIdx)}
              >
                <input
                  type={question.type === 'multiple' ? 'checkbox' : 'radio'}
                  name={`question-${currentQuestion}`}
                  checked={(answers[currentQuestion] || []).includes(optIdx)}
                  onChange={() => {}}
                />
                <span>{option.text}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="nav-buttons">
        <button
          className="btn btn-secondary nav-button"
          onClick={goToPrevious}
          disabled={currentQuestion === 0}
        >
          <i className="bi bi-chevron-left"></i>
          Câu Trước
        </button>

        {currentQuestion === quizData.questions.length - 1 ? (
          <button
            className="btn btn-success nav-button"
            disabled={!allQuestionsAnswered}
            onClick={() => {
              const score = calculateScore();
              alert(`Kết quả: ${score}/${quizData.questions.length} câu đúng\nTỷ lệ: ${Math.round((score / quizData.questions.length) * 100)}%`);
            }}
          >
            <i className="bi bi-flag-fill"></i>
            Hoàn Thành - {calculateScore()}/{quizData.questions.length}
          </button>
        ) : (
          <button
            className="btn btn-primary nav-button"
            onClick={goToNext}
          >
            Câu Tiếp
            <i className="bi bi-chevron-right"></i>
          </button>
        )}
      </div>

      {/* Question Navigation */}
      <div style={{ background: 'var(--light-bg)', padding: '1.5rem', borderRadius: '12px', marginTop: '2rem' }}>
        <h4 style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '1rem' }}>
          <i className="bi bi-diagram-2 me-2"></i>
          Danh Sách Câu Hỏi
        </h4>
        <div className="question-pagination">
          {quizData.questions.map((_, qIndex) => (
            <button
              key={qIndex}
              className={`pagination-btn ${qIndex === currentQuestion ? 'active' : ''} ${answers[qIndex] ? 'answered' : ''}`}
              onClick={() => setCurrentQuestion(qIndex)}
              title={`Câu ${qIndex + 1}`}
            >
              {qIndex + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default QuizPreview;
