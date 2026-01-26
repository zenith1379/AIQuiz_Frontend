import React, { useState, useRef } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import QuizPreview from '../components/QuizPreview';
import PDFIngestion from '../components/PDFIngestion';
import './QuestionGenerator.css';

const defaultQuestion = () => ({
  id: crypto.randomUUID(),
  text: '',
  image: null,
  audio: null,
  choices: [
    { id: crypto.randomUUID(), text: '' },
    { id: crypto.randomUUID(), text: '' },
    { id: crypto.randomUUID(), text: '' },
    { id: crypto.randomUUID(), text: '' }
  ],
  correctChoiceId: null
});

const QuestionGenerator = () => {
  const { t } = useI18n();
  const [topic, setTopic] = useState('');
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quizId, setQuizId] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const pdfIngestionRef = useRef(null);

  const MATCHING_FORMAT_HINT = 'Matching quizzes must return matching_pairs with term and definition pairs for every question; do not convert them into single-answer choices.';
  const MULTIPLE_FORMAT_HINT = 'Multiple-answer quizzes must set question_type to "multiple", provide exactly four plausible choices, and mark at least two choices with is_correct: true for each question.';
  const GENERAL_FORMAT_HINT = 'When question_type is general, return a balanced mix: 60% SINGLE choice, 20% FILLBLANK, 20% MATCHING. Ensure each matching question uses matching_pairs with term/definition entries and fillblank questions contain _____ in the prompt. Vary topics and difficulty within the requested scope.';
  
  // New options for quiz generation
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState('medium');
  const [questionType, setQuestionType] = useState('general');
  const [grade, setGrade] = useState(''); // New: Grade level

  const normalizeQuestionType = (rawType) => {
    const type = (rawType || '').toLowerCase();
    if (type.includes('match')) return 'matching';
    if (type.includes('fill')) return 'fillblank';
    if (type.includes('multi')) return 'multiple';
    if (type.includes('truefalse')) return 'truefalse';
    if (type.includes('single')) return 'single';
    return type || 'single';
  };

  const formatQuestionsFromBackend = (rawQuestions) => {
    const list = Array.isArray(rawQuestions) ? rawQuestions : [];

    return list.map(q => {
      const questionText = q.question_text || q.text || '';
      const qType = normalizeQuestionType(q.question_type || q.type);

      const formattedQuestion = {
        id: crypto.randomUUID(),
        text: questionText,
        type: qType,
        image: null,
        audio: null
      };

      const rawChoices = q.choices || q.options || [];
      const normalizeChoice = (choice) => ({
        id: crypto.randomUUID(),
        text: choice.choice_text || choice.text || '',
        isCorrect: choice.is_correct !== undefined ? choice.is_correct : Boolean(choice.isCorrect)
      });

      if (qType === 'matching') {
        const rawMatchingPairs = q.matching_pairs || q.matchingPairs || [];
        const parseMetadata = (metadata) => {
          if (!metadata) return {};
          if (typeof metadata === 'string') {
            try { return JSON.parse(metadata); } catch {
              return {};
            }
          }
          return metadata;
        };

        let matchingPairs = (rawMatchingPairs || []).map(pair => ({
          term: pair.term || pair.left || pair.prompt || '',
          definition: pair.definition || pair.right || pair.answer || ''
        })).filter(pair => pair.term || pair.definition);

        if (!matchingPairs.length && rawChoices.length) {
          matchingPairs = rawChoices.map(choice => {
            const metadata = parseMetadata(choice.metadata);
            return {
              term: choice.choice_text || choice.text || '',
              definition: metadata.definition || metadata.match || choice.definition || ''
            };
          }).filter(pair => pair.term || pair.definition);
        }

        if (!matchingPairs.length && rawChoices.length) {
          matchingPairs = rawChoices.map(choice => ({
            term: choice.choice_text || choice.text || '',
            definition: ''
          }));
        }

        if (!matchingPairs.length) {
          matchingPairs = [
            { term: '', definition: '' },
            { term: '', definition: '' },
            { term: '', definition: '' },
            { term: '', definition: '' }
          ];
        }

        formattedQuestion.matchingPairs = matchingPairs;
        formattedQuestion.choices = rawChoices.map(normalizeChoice);
        formattedQuestion.correctChoiceId = null;
      } else {
        let choices = rawChoices.map(normalizeChoice).filter(c => c.text.trim());

        if (qType === 'fillblank') {
          const correctChoice = choices.find(c => c.isCorrect) || choices[0];
          if (correctChoice) {
            formattedQuestion.correctAnswer = correctChoice.text;
            choices = choices.map(choice => ({
              ...choice,
              isCorrect: choice.id === correctChoice.id
            }));
          }
          formattedQuestion.correctChoiceId = correctChoice ? correctChoice.id : null;
        } else if (qType === 'multiple') {
          if (!choices.some(choice => choice.isCorrect)) {
            choices = choices.map((choice, idx) => ({
              ...choice,
              isCorrect: idx === 0 || idx === 1
            }));
          }
          formattedQuestion.correctChoiceId = null;
        } else {
          const correctChoice = choices.find(c => c.isCorrect) || choices[0];
          choices = choices.map(choice => ({
            ...choice,
            isCorrect: choice.id === correctChoice?.id
          }));
          formattedQuestion.correctChoiceId = correctChoice ? correctChoice.id : null;
        }

        formattedQuestion.choices = choices;
      }

      return formattedQuestion;
    });
  };

  const generate = async () => {
    setLoading(true); setError('');
    try {
      const userId = localStorage.getItem('userId') || '1';
      let formatHint;
      if (questionType === 'matching') {
        formatHint = MATCHING_FORMAT_HINT;
      } else if (questionType === 'multiple') {
        formatHint = MULTIPLE_FORMAT_HINT;
      } else if (questionType === 'general') {
        formatHint = GENERAL_FORMAT_HINT;
      }

      // Get PDF file from PDFIngestion component if available
      const pdfFile = pdfIngestionRef.current?.getFile();
      
      let pdfContent = null;
      if (pdfFile) {
        // PDF has been uploaded
        pdfContent = {
          name: pdfFile.name,
          type: pdfFile.type,
          size: pdfFile.size
        };
      }

      const data = await api.generateQuiz(topic, userId, {
        questionCount,
        difficulty,
        questionType,
        grade, // Include grade in the request
        formatHint,
        pdfFile: pdfContent // Include PDF info with extracted text
      });
      
      console.log('Raw API Response:', data);
      console.log('Response structure:', {
        hasQuiz: !!data.quiz,
        hasQuestions: !!data.questions,
        quizQuestions: data.quiz?.questions,
        directQuestions: data.questions
      });
      
      if (data.error) {
        setError(data.error);
        setLoading(false);
        return;
      }
      
      // Extract questions from response
      const questions = data.quiz?.questions || data.questions;
      
      console.log('Extracted questions:', questions);
      
      // Check if questions exists and is an array
      if (!questions || !Array.isArray(questions)) {
        console.error('Invalid questions format:', { questions, type: typeof questions });
        setError('Invalid response from AI server. Please check if Ollama is running.');
        setLoading(false);
        return;
      }
      
      // Store quiz_id for later use
      if (data.quiz?.quiz_id) {
        setQuizId(data.quiz.quiz_id);
      }
      
      const formattedQuestions = formatQuestionsFromBackend(questions);
      
      console.log('Formatted questions:', formattedQuestions);
      setQuestions(formattedQuestions);
    } catch (e) {
      console.error('Generate error:', e);
      setError('Failed to generate questions: ' + e.message);
    } finally { setLoading(false); }
  };

  const handlePdfQuestionsGenerated = (rawQuestions) => {
    const formatted = formatQuestionsFromBackend(rawQuestions);
    setQuestions(prev => [...prev, ...formatted]);
  };

  const onFileChange = (qid, type, file) => {
    setQuestions(prev => prev.map(q => q.id === qid ? { ...q, [type]: file } : q));
  };

  const setChoiceText = (qid, cid, value) => {
    setQuestions(prev => prev.map(q => q.id === qid ? { ...q, choices: q.choices.map(c => c.id===cid? { ...c, text: value } : c) } : q));
  };

  const setCorrect = (qid, cid) => {
    setQuestions(prev => prev.map(q => q.id === qid ? { ...q, correctChoiceId: cid } : q));
  };

  const save = async () => {
    try {
      const userIdStr = localStorage.getItem('userId');
      if (!userIdStr) {
        alert(t('PleaseLoginFirst') || 'Please login first');
        return;
      }
      const userId = parseInt(userIdStr);
      console.log('Starting save...', { userId, topic, questionCount: questions.length });
      
      // Create quiz
      console.log('Creating quiz...');
      const quizResult = await api.createQuiz(userId, topic);
      console.log('Quiz created:', quizResult);

      const newQuizId = quizResult.quizId || quizResult.quiz_id || quizResult.id || quizResult?.quiz?.quiz_id;
      if (!newQuizId) {
        throw new Error('Invalid quiz response: missing quiz ID');
      }
      setQuizId(newQuizId);
      
      // Save each question with choices
      console.log(`Saving ${questions.length} questions...`);
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        console.log(`Question ${i + 1}:`, { text: q.text, type: q.type, choicesCount: q.choices?.length, matchingPairsCount: q.matchingPairs?.length });
        
        try {
          const baseType = q.type || 'single';
          const questionText = (q.text || '').trim();

          const questionPayload = {
            text: questionText,
            type: baseType
          };

          if (baseType === 'matching') {
            const pairs = (q.matchingPairs || [])
              .filter(pair => pair && pair.term?.trim() && pair.definition?.trim())
              .map(pair => ({
                term: pair.term.trim(),
                definition: pair.definition.trim()
              }));

            if (!pairs.length) {
              throw new Error('Matching question is missing valid term/definition pairs');
            }

            questionPayload.matchingPairs = pairs;
            questionPayload.choices = pairs.map(pair => ({
              text: pair.term,
              isCorrect: true,
              metadata: { definition: pair.definition }
            }));
          } else {
            const choices = (q.choices || [])
              .filter(choice => choice?.text && choice.text.trim())
              .map(choice => ({
                text: choice.text.trim(),
                isCorrect: Boolean(choice.isCorrect || choice.id === q.correctChoiceId)
              }));

            if (choices.length < 2) {
              throw new Error('Each non-matching question needs at least two choices');
            }

            if (!choices.some(choice => choice.isCorrect)) {
              const first = choices[0];
              choices[0] = { ...first, isCorrect: true };
            }

            questionPayload.choices = choices;

            if (baseType === 'fillblank') {
              const correct = q.correctAnswer || choices.find(c => c.isCorrect)?.text || '';
              questionPayload.correctAnswer = correct;
              questionPayload.choices = choices.map(choice => ({
                ...choice,
                isCorrect: choice.text === correct
              }));
            }
          }

          const result = await api.addQuestion(newQuizId, questionPayload);
          console.log(`Question ${i + 1} saved:`, result);
        } catch (err) {
          console.error(`Failed to save question ${i + 1}:`, err);
          throw new Error(`Question ${i + 1} failed: ${err.message}`);
        }
      }
      
      console.log('All questions saved successfully!');
      alert(`${t('QuizSavedSuccess') || 'Quiz saved successfully!'} ID: ${newQuizId}\n${t('Questions') || 'Questions'}: ${questions.length}`);
    } catch (e) {
      console.error('💥 Save failed:', e);
      alert(`${t('SaveFailedPrefix') || 'Failed to save:'} ${e.message}`);
    }
  };

  const previewQuizData = {
    title: topic || 'AI Generated Quiz',
    description: `Preview • ${questionCount} question(s) • ${difficulty}${grade ? ` • ${grade}` : ''} • ${questionType}`,
    questions: questions.map(q => {
      const baseChoices = (q.choices || []).map(choice => ({
        text: choice.text,
        isCorrect: Boolean(choice.isCorrect || choice.id === q.correctChoiceId)
      }));

      return {
        text: q.text,
        type: q.type,
        options: baseChoices,
        choices: baseChoices,
        matchingPairs: q.type === 'matching' ? (q.matchingPairs || []) : undefined
      };
    })
  };

  return (
    <div className="generator-page">
      <div className="generator-header">
        <h2>{t('AIGeneratorTitle')}</h2>
        <p>{t('AIGeneratorSubtitle')}</p>
      </div>

      <PDFIngestion
        ref={pdfIngestionRef}
        onTopicsExtracted={(topics) => {
          if (!topic && topics?.length) {
            setTopic(topics[0]);
          }
        }}
        onQuestionsGenerated={handlePdfQuestionsGenerated}
      />
      
      {/* Generation Options */}
      <div className="generation-options">
        <div className="options-grid">
          {/* Question Count */}
          <div className="option-group">
            <label className="option-label">
              <i className="bi bi-list-ol"></i> {t('NumQuestionsLabel') || 'Number of Questions'}
            </label>
            <select 
              className="form-select"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
            >
              <option value={1}>{t('NumQuestions1') || '1 question'}</option>
              <option value={3}>{t('NumQuestions3') || '3 questions'}</option>
              <option value={5}>{t('NumQuestions5') || '5 questions'}</option>
              <option value={10}>{t('NumQuestions10') || '10 questions'}</option>
              <option value={15}>{t('NumQuestions15') || '15 questions'}</option>
              <option value={20}>{t('NumQuestions20') || '20 questions'}</option>
            </select>
          </div>

          {/* Difficulty Level */}
          <div className="option-group">
            <label className="option-label">
              <i className="bi bi-speedometer2"></i> {t('DifficultyLabel') || 'Difficulty Level'}
            </label>
            <select 
              className="form-select"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="easy">{t('DifficultyEasy') || 'Easy - Beginner friendly'}</option>
              <option value="medium">{t('DifficultyMedium') || 'Medium - Intermediate'}</option>
              <option value="hard">{t('DifficultyHard') || 'Hard - Advanced'}</option>
            </select>
          </div>

          {/* Grade Level - NEW */}
          <div className="option-group">
            <label className="option-label">
              <i className="bi bi-mortarboard-fill"></i> {t('GradeLabel') || 'Grade Level'}
            </label>
            <select 
              className="form-select"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
            >
              <option value="">{t('GradeAny') || 'Any Grade'}</option>
              <option value="elementary">{t('GradeElementary') || 'Elementary (Grades 1-5)'}</option>
              <option value="middle">{t('GradeMiddle') || 'Middle School (Grades 6-8)'}</option>
              <option value="high">{t('GradeHigh') || 'High School (Grades 9-12)'}</option>
              <option value="college">{t('GradeCollege') || 'College/University'}</option>
              <option value="grade1">{t('Grade1') || 'Grade 1'}</option>
              <option value="grade2">{t('Grade2') || 'Grade 2'}</option>
              <option value="grade3">{t('Grade3') || 'Grade 3'}</option>
              <option value="grade4">{t('Grade4') || 'Grade 4'}</option>
              <option value="grade5">{t('Grade5') || 'Grade 5'}</option>
              <option value="grade6">{t('Grade6') || 'Grade 6'}</option>
              <option value="grade7">{t('Grade7') || 'Grade 7'}</option>
              <option value="grade8">{t('Grade8') || 'Grade 8'}</option>
              <option value="grade9">{t('Grade9') || 'Grade 9'}</option>
              <option value="grade10">{t('Grade10') || 'Grade 10'}</option>
              <option value="grade11">{t('Grade11') || 'Grade 11'}</option>
              <option value="grade12">{t('Grade12') || 'Grade 12'}</option>
            </select>
          </div>

          {/* Question Type */}
          <div className="option-group">
            <label className="option-label">
              <i className="bi bi-card-checklist"></i> {t('QuestionFormatLabel') || 'Question Format'}
            </label>
            <select 
              className="form-select"
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value)}
            >
              <option value="general">{t('QuestionFormatGeneral') || 'General - Mixed formats'}</option>
              <option value="single">{t('QuestionFormatSingle') || 'Single Choice - Multiple choice only'}</option>
              <option value="multiple">{t('QuestionFormatMultiple') || 'Multiple Answers - Multi-select'}</option>
              <option value="fillblank">{t('QuestionFormatFillblank') || 'Fill in the Blank'}</option>
              <option value="matching">{t('QuestionFormatMatching') || 'Matching Questions'}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="generator-controls">
        <input 
          className="form-control" 
          placeholder={t('EnterTopic') || 'Enter topic (e.g., Python Programming, World History, Mathematics)'} 
          value={topic} 
          onChange={(e)=>setTopic(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter' && topic.trim() && !loading) {
              generate();
            }
          }}
        />
        <button className="btn btn-primary" onClick={generate} disabled={!topic || loading}>
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
              {t('Generating') || 'Generating…'}
            </>
          ) : (
            <>
              <i className="bi bi-magic me-2"></i>
              {t('Generate') || 'Generate Quiz'}
            </>
          )}
        </button>
      </div>

      {questionType === 'matching' && (
        <div className="alert alert-warning mt-2" style={{ fontSize: '0.95rem' }}>
          <i className="bi bi-info-circle me-2"></i>
          {MATCHING_FORMAT_HINT}
        </div>
      )}
      {questionType === 'multiple' && (
        <div className="alert alert-warning mt-2" style={{ fontSize: '0.95rem' }}>
          <i className="bi bi-info-circle me-2"></i>
          {MULTIPLE_FORMAT_HINT}
        </div>
      )}
      {error && <div className="alert alert-danger mt-2">{error}</div>}

      <div className="questions-list">
        {questions.map((q, idx) => (
          <div key={q.id} className="question-card">
            <div className="question-header">
              <h4>
                Question {idx + 1} 
                <span className="question-type-badge" style={{
                  marginLeft: '1rem',
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '12px',
                  backgroundColor: q.type === 'matching' ? '#8b5cf6' : q.type === 'fillblank' ? '#10b981' : '#6366f1',
                  color: 'white',
                  fontWeight: '600'
                }}>
                  {q.type === 'matching'
                    ? 'Matching'
                    : q.type === 'fillblank'
                      ? 'Fill Blank'
                      : q.type === 'multiple'
                        ? 'Multiple Answers'
                        : 'Single Choice'}
                </span>
              </h4>
              <input className="form-control" value={q.text} onChange={(e)=>setQuestions(prev=>prev.map(p=>p.id===q.id?{...p, text:e.target.value}:p))} />
            </div>
            <div className="media-inputs">
              <div>
                <label className="form-label">Image</label>
                <input type="file" accept="image/*" onChange={(e)=>onFileChange(q.id, 'image', e.target.files?.[0] ?? null)} />
              </div>
              <div>
                <label className="form-label">Audio</label>
                <input type="file" accept="audio/*" onChange={(e)=>onFileChange(q.id, 'audio', e.target.files?.[0] ?? null)} />
              </div>
            </div>
            
            {/* Display based on question type */}
            {q.type === 'matching' && q.matchingPairs ? (
              <div className="matching-pairs-display">
                <h5 style={{fontSize: '0.9rem', color: '#8b5cf6', marginBottom: '1rem'}}>
                  <i className="bi bi-arrows-angle-expand me-2"></i>
                  Matching Pairs
                </h5>
                {q.matchingPairs.map((pair, pIdx) => (
                  <div key={pIdx} className="matching-pair-row" style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 40px 1fr',
                    gap: '1rem',
                    marginBottom: '0.75rem',
                    alignItems: 'center'
                  }}>
                    <input 
                      className="form-control" 
                      value={pair.term}
                      onChange={(e) => {
                        const newPairs = [...q.matchingPairs];
                        newPairs[pIdx].term = e.target.value;
                        setQuestions(prev => prev.map(p => p.id === q.id ? {...p, matchingPairs: newPairs} : p));
                      }}
                      placeholder="Term"
                    />
                    <i className="bi bi-arrow-left-right" style={{color: '#8b5cf6', textAlign: 'center'}}></i>
                    <input 
                      className="form-control" 
                      value={pair.definition}
                      onChange={(e) => {
                        const newPairs = [...q.matchingPairs];
                        newPairs[pIdx].definition = e.target.value;
                        setQuestions(prev => prev.map(p => p.id === q.id ? {...p, matchingPairs: newPairs} : p));
                      }}
                      placeholder="Definition"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="choices-grid">
                {q.choices.map((c, i) => (
                  <label
                    key={c.id}
                    className={`choice-edit ${c.isCorrect ? 'correct' : ''}`}
                  >
                    <input
                      type={q.type === 'multiple' ? 'checkbox' : 'radio'}
                      name={`correct_${q.id}`}
                      checked={Boolean(c.isCorrect || q.correctChoiceId === c.id)}
                      onChange={() => {
                        if (q.type === 'multiple') {
                          setQuestions(prev => prev.map(question => {
                            if (question.id !== q.id) return question;
                            const updatedChoices = question.choices.map(choice =>
                              choice.id === c.id ? { ...choice, isCorrect: !choice.isCorrect } : choice
                            );
                            return { ...question, choices: updatedChoices };
                          }));
                        } else {
                          setCorrect(q.id, c.id);
                          setQuestions(prev => prev.map(question => {
                            if (question.id !== q.id) return question;
                            const updatedChoices = question.choices.map(choice => ({
                              ...choice,
                              isCorrect: choice.id === c.id
                            }));
                            return { ...question, choices: updatedChoices };
                          }));
                        }
                      }}
                    />
                    <input
                      className="form-control"
                      value={c.text}
                      onChange={(e)=>setChoiceText(q.id, c.id, e.target.value)}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="generator-actions" style={{ display: 'flex', gap: '1rem' }}>
        <button
          className="btn btn-outline-primary"
          type="button"
          onClick={() => setShowPreview(true)}
          disabled={!questions.length}
        >
          <i className="bi bi-eye"></i> Preview Quiz
        </button>
        <button className="btn btn-success" onClick={save} disabled={!questions.length}>Save Quiz</button>
      </div>

      {showPreview && (
        <div
          className="preview-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(17, 24, 39, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1050
          }}
        >
          <div
            className="preview-modal"
            style={{
              backgroundColor: '#fff',
              borderRadius: '16px',
              width: 'min(900px, 90vw)',
              maxHeight: '85vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.15)'
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem 1.5rem',
                borderBottom: '1px solid #e5e7eb'
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
                <i className="bi bi-eye me-2"></i>
                Xem trước Quiz
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-light"
                onClick={() => setShowPreview(false)}
              >
                <i className="bi bi-x-lg"></i>
              </button>
            </div>
            <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
              <QuizPreview quizData={previewQuizData} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionGenerator;
