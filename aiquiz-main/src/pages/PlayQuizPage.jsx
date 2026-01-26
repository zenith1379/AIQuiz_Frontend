import React, { useEffect, useState, useRef } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import { io } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react';
import { soundManager } from '../utils/soundManager';
import SoundControl from '../components/SoundControl';

const PlayQuizPage = ({ setCurrentPage, setQuizData }) => {
  const { t } = useI18n();
  const [quizzes, setQuizzes] = useState([]);
  const [filteredQuizzes, setFilteredQuizzes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [hostCode, setHostCode] = useState(null);
  const [selectedQuizForHost, setSelectedQuizForHost] = useState(null);
  const [joinedStudents, setJoinedStudents] = useState([]);
  const [sessionId, setSessionId] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    loadQuizzes();
    
    // Listen for quiz updates to reload the list
    const handleQuizUpdate = () => {
      loadQuizzes();
    };
    window.addEventListener('quiz-updated', handleQuizUpdate);
    
    return () => {
      window.removeEventListener('quiz-updated', handleQuizUpdate);
    };
  }, []);

  const normalizeQuestionType = (rawType) => {
    const type = (rawType || '').toLowerCase();
    if (type.includes('match')) return 'matching';
    if (type.includes('fill')) return 'fillblank';
    if (type.includes('multi')) return 'multiple';
    if (type.includes('truefalse')) return 'truefalse';
    if (type.includes('single')) return 'single';
    return type || 'single';
  };

  const loadQuizzes = async () => {
    try {
      const userId = localStorage.getItem('userId');
      if (!userId) {
        setLoading(false);
        return;
      }
      const data = await api.getQuizzes(userId);
      setQuizzes(data);
      setFilteredQuizzes(data);
    } catch (e) {
      console.error('Failed to load quizzes:', e);
    } finally {
      setLoading(false);
    }
  };

  // Filter quizzes based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredQuizzes(quizzes);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = quizzes.filter(quiz => 
        quiz.title.toLowerCase().includes(query) ||
        (quiz.description && quiz.description.toLowerCase().includes(query))
      );
      setFilteredQuizzes(filtered);
    }
  }, [searchQuery, quizzes]);

  const handleEditQuiz = async (quiz) => {
    try {
      const questionsData = await api.getQuestions(quiz.quiz_id);
      
      const questionsWithChoices = await Promise.all(
        questionsData.map(async (q) => {
          const choices = await api.getChoices(q.question_id);
          const parseMetadata = (metadata) => {
            if (!metadata) return {};
            if (typeof metadata === 'string') {
              try { return JSON.parse(metadata); } catch (err) {
                console.warn('Failed to parse choice metadata', metadata, err);
                return {};
              }
            }
            return metadata;
          };

          const questionType = normalizeQuestionType(q.question_type || q.type);

          if (questionType === 'matching') {
            const matchingPairs = choices.map(choice => {
              const metadata = parseMetadata(choice.metadata);
              return {
                term: choice.choice_text,
                definition: metadata.definition || metadata.match || ''
              };
            }).filter(pair => pair.term || pair.definition);

            const safePairs = matchingPairs.length ? matchingPairs : [
              { term: '', definition: '' },
              { term: '', definition: '' },
              { term: '', definition: '' },
              { term: '', definition: '' }
            ];

            return {
              text: q.question_text,
              type: 'matching',
              image: q.image_url || null,
              audio: q.audio_url || null,
              matchingPairs: safePairs,
              options: []
            };
          }

          return {
            text: q.question_text,
            type: questionType,
            image: q.image_url || null,
            audio: q.audio_url || null,
            options: choices.map(c => ({
              text: c.choice_text,
              isCorrect: c.is_correct
            }))
          };
        })
      );
      
      setQuizData({
        quiz_id: quiz.quiz_id,
        title: quiz.title,
        description: quiz.description || '',
        image: quiz.image || null,
        questions: questionsWithChoices
      });
      
      setCurrentPage('create');
    } catch (e) {
      console.error('Failed to load quiz for editing:', e);
      alert('Error loading quiz for editing');
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    if (!confirm('Are you sure you want to delete this quiz?')) return;
    
    try {
      await api.deleteQuiz(quizId);
      setQuizzes(quizzes.filter(q => q.quiz_id !== quizId));
    } catch (e) {
      console.error('Failed to delete quiz:', e);
      alert('Error deleting quiz');
    }
  };

  const handleRequestPublic = async (quizId) => {
    if (!confirm('Request to publish this quiz to the community? It will be reviewed by administrators.')) return;
    try {
      await api.requestPublic(quizId);
      alert('Request submitted! Your quiz will be reviewed by administrators.');
      await loadQuizzes();
    } catch (e) {
      console.error('Failed to request public:', e);
      alert('Failed to submit request: ' + e.message);
    }
  };

  const handleHostQuiz = async (quiz) => {
    try {
      const userId = localStorage.getItem('userId');
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Create session on backend
      const session = await api.createQuizSession({
        quiz_id: quiz.quiz_id,
        host_id: userId,
        session_code: code
      });
      
      setHostCode(code);
      setSessionId(session.session_id);
      setSelectedQuizForHost(quiz);
      setJoinedStudents([]);
      
      // Connect to Socket.IO
      const socket = io('http://localhost:3000', {
        query: { sessionCode: code, role: 'host' }
      });
      
      socketRef.current = socket;
      
      // Listen for student joins
      socket.on('student-joined', (student) => {
        setJoinedStudents(prev => [...prev, student]);
        soundManager.play('student-join');
      });
      
      // Listen for student leaves
      socket.on('student-left', (studentId) => {
        setJoinedStudents(prev => prev.filter(s => s.id !== studentId));
      });
      
      // Listen for play-sound events
      socket.on('play-sound', (soundName) => {
        soundManager.play(soundName);
      });
      
      socket.on('connect', () => {
        console.log('Connected to quiz session');
        soundManager.play('notification');
      });
      
    } catch (error) {
      console.error('Failed to create session:', error);
      alert('Failed to create quiz session');
    }
  };

  const handleShareQuiz = (quiz) => {
    const shareUrl = `${window.location.origin}/quiz/${quiz.quiz_id}`;
    navigator.clipboard.writeText(shareUrl);
    alert('Link đã được sao chép vào clipboard!\n' + shareUrl);
  };

  const closeHostModal = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setHostCode(null);
    setSelectedQuizForHost(null);
    setJoinedStudents([]);
  };
  
  const handleStartQuiz = async () => {
    if (socketRef.current) {
      soundManager.play('quiz-start');
      socketRef.current.emit('start-quiz', {
        sessionId,
        quizId: selectedQuizForHost.quiz_id
      });
      alert('Quiz started! Students can now begin answering.');
      closeHostModal();
    }
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div className="spinner-border text-primary" role="status"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1><i className="bi bi-building" style={{ marginRight: '0.5rem', color: 'var(--primary)' }}></i>Library</h1>
        <p className="dashboard-subtitle">Manage your quizzes: Edit, Delete, or Host for students</p>
      </div>

      {/* Search Bar */}
      <div className="library-search" style={{
        marginBottom: '2rem',
        position: 'relative'
      }}>
        <div style={{
          position: 'relative',
          maxWidth: '600px',
          margin: '0 auto'
        }}>
          <i className="bi bi-search" style={{
            position: 'absolute',
            left: '1rem',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#9ca3af',
            fontSize: '1.2rem',
            pointerEvents: 'none'
          }}></i>
          <input
            type="text"
            placeholder="Search quizzes by title or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '1rem 1rem 1rem 3rem',
              border: '2px solid #e5e7eb',
              borderRadius: '12px',
              fontSize: '1rem',
              outline: 'none',
              transition: 'all 0.3s',
              background: 'white'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#667eea';
              e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.15)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#e5e7eb';
              e.target.style.boxShadow = 'none';
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '1rem',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'none',
                border: 'none',
                color: '#9ca3af',
                cursor: 'pointer',
                fontSize: '1.2rem',
                padding: '0.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <i className="bi bi-x-circle-fill"></i>
            </button>
          )}
        </div>
        {searchQuery && (
          <p style={{
            textAlign: 'center',
            marginTop: '0.75rem',
            color: '#6b7280',
            fontSize: '0.9rem'
          }}>
            Found {filteredQuizzes.length} quiz{filteredQuizzes.length !== 1 ? 'zes' : ''}
          </p>
        )}
      </div>

      {filteredQuizzes.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center' }}>
          <h3>{searchQuery ? 'No quizzes found' : 'No quizzes available'}</h3>
          <p style={{ color: '#9ca3af', marginBottom: '2rem' }}>
            {searchQuery ? `No quizzes match "${searchQuery}"` : 'Create your first quiz to get started!'}
          </p>
          {searchQuery ? (
            <button className="btn btn-secondary" onClick={() => setSearchQuery('')}>
              Clear Search
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setCurrentPage('create')}>
              Create Quiz
            </button>
          )}
        </div>
      ) : (
        <div className="quiz-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '1.5rem',
          marginTop: '2rem'
        }}>
          {filteredQuizzes.map(quiz => (
            <div 
              key={quiz.quiz_id}
              className="quiz-card-edit"
              style={{
                background: 'white',
                borderRadius: '16px',
                padding: '1.5rem',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                transition: 'all 0.3s ease',
                border: '2px solid #e5e7eb',
                display: 'flex',
                flexDirection: 'column',
                height: '100%'
              }}
            >
              <div style={{
                width: '100%',
                height: '150px',
                background: quiz.image ? 'transparent' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                borderRadius: '12px',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '48px',
                position: 'relative',
                overflow: 'hidden'
              }}>
                {quiz.image ? (
                  <img 
                    src={quiz.image}
                    alt={quiz.title}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                ) : (
                  <span aria-hidden="true" style={{ color: 'white' }}>{(quiz.title || 'Q').charAt(0).toUpperCase()}</span>
                )}
              </div>
              <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem' }}>{quiz.title}</h3>
              <p style={{ color: '#6b7280', margin: '0 0 1rem 0', fontSize: '0.9rem' }}>
                {quiz.description}
              </p>
              <div style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: '1rem' }}>
                {new Date(quiz.created_at).toLocaleDateString()}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: 'auto' }}>
                <button 
                  className="btn btn-sm"
                  onClick={() => {
                    soundManager.play('button-click');
                    handleRequestPublic(quiz.quiz_id);
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #4ade80 0%, #22c55e 100%)',
                    color: 'white',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.5rem 1rem',
                    fontWeight: '500',
                    width: '100%'
                  }}
                >
                  Request Public
                </button>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button 
                    className="btn btn-sm"
                    onClick={() => {
                      soundManager.play('button-click');
                      handleEditQuiz(quiz);
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      color: 'white',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0.5rem 1rem',
                      fontWeight: '500'
                    }}
                  >
                    Edit
                  </button>
                  <button 
                    className="btn btn-sm" 
                    onClick={() => handleDeleteQuiz(quiz.quiz_id)}
                    style={{
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      color: 'white',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0.5rem 1rem',
                      fontWeight: '500'
                    }}
                  >
                    Delete
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button 
                    className="btn btn-sm"
                    onClick={() => {
                      soundManager.play('button-click');
                      handleHostQuiz(quiz);
                    }}
                    style={{
                      background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                      color: 'white',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0.5rem 1rem',
                      fontWeight: '500'
                    }}
                  >
                    Host
                  </button>
                  <button 
                    className="btn btn-sm"
                    onClick={() => handleShareQuiz(quiz)}
                    style={{
                      background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                      color: 'white',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0.5rem 1rem',
                      fontWeight: '500'
                    }}
                  >
                    Share
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Host Modal with QR Code and Student Management */}
      {hostCode && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '20px',
            maxWidth: '900px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <button 
              onClick={closeHostModal}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                background: 'transparent',
                border: 'none',
                fontSize: '1.5rem',
                cursor: 'pointer',
                color: '#9ca3af',
                zIndex: 10
              }}
            >
              <i className="bi bi-x"></i>
            </button>
            
            {/* Header */}
            <div style={{ padding: '2rem', borderBottom: '2px solid #e5e7eb', textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '0.5rem' }}>🎮</div>
              <h2 style={{ marginBottom: '0.5rem', color: '#1f2937' }}>Host Quiz Session</h2>
              <p style={{ color: '#6b7280', margin: 0 }}>{selectedQuizForHost?.title}</p>
            </div>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '1.5rem',
              padding: '2rem'
            }}>
              {/* Left Panel - QR Code & Join Code */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1.5rem'
              }}>
                <div style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  padding: '2rem',
                  borderRadius: '16px',
                  textAlign: 'center'
                }}>
                  <div style={{
                    fontSize: '2.5rem',
                    fontWeight: 'bold',
                    color: 'white',
                    letterSpacing: '0.5rem',
                    fontFamily: 'monospace',
                    marginBottom: '0.5rem'
                  }}>
                    {hostCode}
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '0.85rem', margin: 0 }}>
                    Join Code
                  </p>
                </div>
                
                <div style={{
                  background: 'white',
                  padding: '1.5rem',
                  borderRadius: '16px',
                  border: '2px solid #e5e7eb',
                  textAlign: 'center'
                }}>
                  <QRCodeSVG 
                    value={`${window.location.origin}/join/${hostCode}`}
                    size={200}
                    level="H"
                    includeMargin={true}
                  />
                  <p style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '1rem', marginBottom: 0 }}>
                    <i className="bi bi-qr-code"></i> Scan to join
                  </p>
                </div>
              </div>
              
              {/* Right Panel - Student Management */}
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '1rem'
              }}>
                <div style={{
                  background: '#f9fafb',
                  padding: '1rem 1.5rem',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1f2937' }}>
                    <i className="bi bi-people-fill"></i> Students
                  </h3>
                  <span style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '20px',
                    fontSize: '0.9rem',
                    fontWeight: 'bold'
                  }}>
                    {joinedStudents.length}
                  </span>
                </div>
                
                <div style={{
                  flex: 1,
                  background: '#f9fafb',
                  borderRadius: '12px',
                  padding: '1rem',
                  maxHeight: '350px',
                  overflowY: 'auto'
                }}>
                  {joinedStudents.length === 0 ? (
                    <div style={{
                      textAlign: 'center',
                      padding: '2rem',
                      color: '#9ca3af'
                    }}>
                      <i className="bi bi-person-plus" style={{ fontSize: '3rem', marginBottom: '1rem', display: 'block' }}></i>
                      <p style={{ margin: 0 }}>Waiting for students to join...</p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {joinedStudents.map((student, index) => (
                        <div
                          key={student.id}
                          style={{
                            background: 'white',
                            padding: '1rem',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            border: '1px solid #e5e7eb',
                            transition: 'all 0.2s'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div style={{
                              width: '40px',
                              height: '40px',
                              borderRadius: '50%',
                              background: `linear-gradient(135deg, ${['#667eea', '#4facfe', '#43e97b', '#fa709a'][index % 4]} 0%, ${['#764ba2', '#00f2fe', '#38f9d7', '#fee140'][index % 4]} 100%)`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontWeight: 'bold',
                              fontSize: '1.1rem'
                            }}>
                              {student.name?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div>
                              <div style={{ fontWeight: '600', color: '#1f2937' }}>
                                {student.name || 'Anonymous'}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                                Joined {new Date(student.joinedAt).toLocaleTimeString()}
                              </div>
                            </div>
                          </div>
                          <button
                            onClick={() => handleKickStudent(student.id)}
                            style={{
                              background: 'transparent',
                              border: '2px solid #ef4444',
                              color: '#ef4444',
                              padding: '0.5rem 1rem',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              fontSize: '0.85rem',
                              fontWeight: '600',
                              transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.background = '#ef4444';
                              e.target.style.color = 'white';
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.background = 'transparent';
                              e.target.style.color = '#ef4444';
                            }}
                          >
                            <i className="bi bi-person-dash"></i> Kick
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Footer - Start Button */}
            <div style={{
              padding: '1.5rem 2rem',
              borderTop: '2px solid #e5e7eb',
              display: 'flex',
              gap: '1rem'
            }}>
              <button 
                className="btn btn-outline-secondary"
                onClick={closeHostModal}
                style={{ flex: 1, padding: '0.75rem' }}
              >
                <i className="bi bi-x-circle"></i> Cancel
              </button>
              <button 
                className="btn btn-primary"
                onClick={handleStartQuiz}
                disabled={joinedStudents.length === 0}
                style={{
                  flex: 2,
                  padding: '0.75rem',
                  background: joinedStudents.length === 0 ? '#9ca3af' : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                  border: 'none',
                  fontWeight: '600',
                  fontSize: '1.05rem'
                }}
              >
                <i className="bi bi-play-fill"></i> Start Quiz {joinedStudents.length > 0 && `(${joinedStudents.length} students)`}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Sound Control Widget */}
      <SoundControl />
    </div>
  );
};

export default PlayQuizPage;
