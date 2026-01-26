import React, { useState } from 'react';
import { api } from '../services/api';
import QuestionForm from './QuestionForm';

const QuizBuilder = ({ quizData, setQuizData }) => {
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [quizImage, setQuizImage] = useState(null);
  const [quizImagePreview, setQuizImagePreview] = useState(quizData.image || null);
  const [saving, setSaving] = useState(false);

  const handleTitleChange = (e) => {
    setQuizData({
      ...quizData,
      title: e.target.value
    });
  };

  const handleDescriptionChange = (e) => {
    setQuizData({
      ...quizData,
      description: e.target.value
    });
  };

  const handleQuizImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setQuizImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setQuizImagePreview(reader.result);
        setQuizData({
          ...quizData,
          image: reader.result
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const addQuestion = (question) => {
    if (editingIndex !== null) {
      const updatedQuestions = [...quizData.questions];
      updatedQuestions[editingIndex] = question;
      setQuizData({
        ...quizData,
        questions: updatedQuestions
      });
      setEditingIndex(null);
    } else {
      setQuizData({
        ...quizData,
        questions: [...quizData.questions, question]
      });
    }
    setShowQuestionForm(false);
  };

  const deleteQuestion = (index) => {
    const updatedQuestions = quizData.questions.filter((_, i) => i !== index);
    setQuizData({
      ...quizData,
      questions: updatedQuestions
    });
  };

  const editQuestion = (index) => {
    setEditingIndex(index);
    setShowQuestionForm(true);
  };

  const saveQuiz = async () => {
    if (!quizData.title || quizData.questions.length === 0) {
      alert('Vui lòng nhập tiêu đề và thêm ít nhất 1 câu hỏi');
      return;
    }

    setSaving(true);
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        alert('Vui lòng đăng nhập');
        return;
      }

      let quizId = quizData.quiz_id;

      if (quizId) {
        // Update existing quiz
        await api.updateQuiz(quizId, {
          title: quizData.title,
          description: quizData.description,
          image: quizData.image
        });

        // Delete old questions
        const existingQuestions = await api.getQuestions(quizId);
        for (const q of existingQuestions) {
          await api.deleteQuestion(q.question_id);
        }
      } else {
        // Create new quiz
        const quizResult = await api.createQuiz(userId, quizData.title);
        quizId = quizResult.quizId || quizResult.quiz_id || quizResult.id || quizResult?.quiz?.quiz_id;

        if (!quizId) {
          throw new Error('Quiz created but no quiz ID returned by backend');
        }
        
        // Update with full details
        await api.updateQuiz(quizId, {
          description: quizData.description,
          image: quizData.image
        });
      }

      // Add questions
      for (const question of quizData.questions) {
        const baseType = question.type || 'single';
        const questionText = (question.text || '').trim();

        const payload = {
          text: questionText,
          type: baseType
        };

        const baseOptions = (question.options || question.choices || [])
          .filter(opt => opt?.text && opt.text.trim())
          .map(opt => ({
            text: opt.text.trim(),
            isCorrect: Boolean(opt.isCorrect),
            metadata: opt.metadata || undefined
          }));

        if (baseType === 'fillblank') {
          const correctAnswerText = question.correctAnswer || baseOptions.find(opt => opt.isCorrect)?.text || '';
          payload.correctAnswer = correctAnswerText;
          payload.choices = baseOptions.map(opt => ({
            ...opt,
            isCorrect: opt.text === correctAnswerText
          }));
        } else if (baseType === 'matching') {
          const pairs = (question.matchingPairs || [])
            .filter(pair => pair?.term && pair?.definition)
            .map(pair => ({
              term: pair.term.trim(),
              definition: pair.definition.trim()
            }));

          if (!pairs.length) {
            throw new Error('Matching question requires at least one term/definition pair');
          }

          payload.matchingPairs = pairs;
          payload.choices = pairs.map(pair => ({
            text: pair.term,
            isCorrect: true,
            metadata: { definition: pair.definition }
          }));
        } else {
          payload.choices = baseOptions;
        }

        await api.addQuestion(quizId, payload);
      }

      alert('Đã lưu quiz thành công!');
      
      // Reload the quiz list to show updated image
      window.dispatchEvent(new CustomEvent('quiz-updated'));
      
      setQuizData({
        title: '',
        description: '',
        image: null,
        questions: []
      });
    } catch (error) {
      console.error('Error saving quiz:', error);
      alert('Lỗi khi lưu quiz');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="quiz-builder">
      {/* Quiz Info Card */}
      <div className="card mb-4">
        <div className="card-header">
          <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
            <i className="bi bi-info-circle me-2"></i>
            Thông Tin Quiz
          </h3>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label className="form-label">Tiêu Đề Quiz</label>
            <input
              type="text"
              className="form-control"
              placeholder="Nhập tiêu đề cho quiz của bạn..."
              value={quizData.title}
              onChange={handleTitleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Mô Tả (Tuỳ Chọn)</label>
            <textarea
              className="form-control"
              placeholder="Nhập mô tả cho quiz..."
              value={quizData.description}
              onChange={handleDescriptionChange}
              style={{ minHeight: '80px' }}
            ></textarea>
          </div>

          <div className="form-group">
            <label className="form-label">
              <i className="bi bi-image"></i> Ảnh Quiz (Tuỳ Chọn)
            </label>
            <input
              type="file"
              className="form-control"
              accept="image/*"
              onChange={handleQuizImageChange}
            />
            {quizImagePreview && (
              <div style={{ marginTop: '1rem' }}>
                <img 
                  src={quizImagePreview} 
                  alt="Quiz preview" 
                  style={{
                    maxWidth: '300px',
                    maxHeight: '200px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    border: '2px solid #e5e7eb'
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Questions Section */}
      <div className="questions-header">
        <h2 className="questions-title">
          <i className="bi bi-question-lg"></i>
          Câu Hỏi
          <span className="questions-count">{quizData.questions.length}</span>
        </h2>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button 
            className="btn btn-success btn-lg"
            onClick={saveQuiz}
            disabled={saving}
          >
            <i className="bi bi-save"></i>
            {saving ? 'Đang lưu...' : 'Lưu Quiz'}
          </button>
          <button 
            className="btn btn-primary btn-lg"
            onClick={() => {
              setEditingIndex(null);
              setShowQuestionForm(true);
            }}
          >
            <i className="bi bi-plus-lg"></i>
            Thêm Câu Hỏi
          </button>
        </div>
      </div>

      {/* Question Form - Only show for new questions */}
      {showQuestionForm && editingIndex === null && (
        <QuestionForm 
          onAdd={addQuestion}
          onCancel={() => {
            setShowQuestionForm(false);
            setEditingIndex(null);
          }}
          initialData={null}
        />
      )}

      {/* Questions List */}
      {quizData.questions.length === 0 ? (
        <div className="empty-state">
          <i className="bi bi-inbox"></i>
          <p>Chưa có câu hỏi nào. Hãy thêm câu hỏi đầu tiên của bạn!</p>
        </div>
      ) : (
        <div className="questions-list">
          {quizData.questions.map((question, index) => (
            <div key={index} className="question-card">
              {editingIndex === index ? (
                <div style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h4 style={{ margin: 0, fontSize: '1rem', color: '#667eea' }}>
                      <i className="bi bi-pencil-square"></i> Chỉnh sửa câu hỏi #{index + 1}
                    </h4>
                    <button 
                      className="btn btn-sm btn-secondary"
                      onClick={() => setEditingIndex(null)}
                      title="Hủy"
                    >
                      <i className="bi bi-x-lg"></i>
                    </button>
                  </div>
                  <QuestionForm 
                    onAdd={addQuestion}
                    onCancel={() => setEditingIndex(null)}
                    initialData={question}
                  />
                </div>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '1rem' }}>
                      <span className="question-number">{index + 1}</span>
                      <div className="question-text">{question.text}</div>
                    </div>

                    <div className="question-meta">
                      <div className="meta-item">
                        <i className="bi bi-list-check"></i>
                        <span>{question.type === 'multiple' ? 'Nhiều đáp án' : 'Một đáp án'}</span>
                      </div>
                      <div className="meta-item">
                        <i className="bi bi-collection"></i>
                        <span>{(question.options || question.choices || []).length} đáp án</span>
                      </div>
                    </div>

                    <div className="options-list">
                      {(question.options || question.choices || []).map((option, optIdx) => (
                        <div key={optIdx} className="option-item">
                          <span className={`option-icon ${option.isCorrect ? 'correct' : 'incorrect'}`}>
                            {option.isCorrect ? <i className="bi bi-check-lg"></i> : <i className="bi bi-x-lg"></i>}
                          </span>
                          <span>{option.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="question-actions">
                    <button 
                      className="btn btn-warning btn-sm"
                      onClick={() => editQuestion(index)}
                      title="Chỉnh sửa"
                    >
                      <i className="bi bi-pencil-fill"></i>
                    </button>
                    <button 
                      className="btn btn-danger btn-sm"
                      onClick={() => deleteQuestion(index)}
                      title="Xóa"
                    >
                      <i className="bi bi-trash-fill"></i>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuizBuilder;
