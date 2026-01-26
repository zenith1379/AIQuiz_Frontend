import React, { useState, useRef, useEffect } from 'react';
import { 
    Mic, 
    MicOff, 
    Send, 
    Volume2, 
    VolumeX,
    Award,
    TrendingUp,
    MessageCircle,
    BookOpen,
    RotateCcw,
    User,
    UserCheck,
    AlertCircle,
    Trash2,
    Play,
    Pause
} from 'lucide-react';
import axios from 'axios';
import './SpeakingPractice.css';
import { API_URL } from '../config';

const SpeakingPractice = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState(null);
    const [audioURL, setAudioURL] = useState('');
    const [transcription, setTranscription] = useState('');
    const [analysis, setAnalysis] = useState(null);
    const [teacherResponse, setTeacherResponse] = useState(null);
    const [loading, setLoading] = useState(false);
    const [practiceMode, setPracticeMode] = useState('conversation');
    const [voiceGender, setVoiceGender] = useState('female');
    const [selectedVoiceName, setSelectedVoiceName] = useState('auto');
    const [availableVoices, setAvailableVoices] = useState([]);
    const [selectedTopic, setSelectedTopic] = useState(null);
    const [topics, setTopics] = useState([]);
    const [history, setHistory] = useState([]);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [currentTab, setCurrentTab] = useState('practice');
    const [contextInfo, setContextInfo] = useState(null);
    const [authError, setAuthError] = useState(false);
    
    // 3-question system states
    const [currentQuestions, setCurrentQuestions] = useState([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [questionRecordings, setQuestionRecordings] = useState({});
    const [questionFeedbacks, setQuestionFeedbacks] = useState({});
    const [sampleAnswer, setSampleAnswer] = useState(null);
    const [sampleVocabulary, setSampleVocabulary] = useState([]);
    const [isPlayingSample, setIsPlayingSample] = useState(false);
    const [showHint, setShowHint] = useState(false);
    const [isLoadingSample, setIsLoadingSample] = useState(false); // Loading state for sample answer
    const [speechRate, setSpeechRate] = useState(0.9); // Default speech rate
    const [currentUtterance, setCurrentUtterance] = useState(null); // Track current utterance
    const [remainingText, setRemainingText] = useState(''); // For resuming speech
    const [playingAudioId, setPlayingAudioId] = useState(null); // Track which history audio is playing

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const synthRef = useRef(window.speechSynthesis);

    useEffect(() => {
        loadTopics();
        loadHistory();
        loadContextInfo();
        loadVoices();
    }, []);

    // Load available voices
    const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        console.log('🎤 Available voices:', voices.length, voices.map(v => `${v.name} (${v.lang})`));

        // Provide a fallback curated list of common voices so the selector shows many options
        const fallbackNames = [
            { name: 'Google US English', lang: 'en-US' },
            { name: 'Google UK English Male', lang: 'en-GB' },
            { name: 'Google UK English Female', lang: 'en-GB' },
            { name: 'Microsoft Zira Desktop - English (United States)', lang: 'en-US' },
            { name: 'Microsoft David Desktop - English (United States)', lang: 'en-US' },
            { name: 'Joanna (Amazon Polly)', lang: 'en-US' },
            { name: 'Matthew (Amazon Polly)', lang: 'en-US' },
            { name: 'Salli (Amazon Polly)', lang: 'en-US' },
            { name: 'Emma', lang: 'en-GB' },
            { name: 'Brian', lang: 'en-GB' },
            { name: 'Ivy', lang: 'en-US' },
            { name: 'Olivia', lang: 'en-US' },
            { name: 'Samantha', lang: 'en-US' },
            { name: 'Alloy', lang: 'en-US' }
        ];

        // Merge real voices with fallback (avoid duplicates by name)
        const combined = [...voices];
        fallbackNames.forEach(fn => {
            if (!combined.find(v => v.name === fn.name)) {
                combined.push({ name: fn.name, lang: fn.lang });
            }
        });

        setAvailableVoices(combined);

        // Reload voices when they change (some browsers load them async)
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = () => {
                const newVoices = window.speechSynthesis.getVoices();
                console.log('🎤 Voices reloaded:', newVoices.length);
                const merged = [...newVoices];
                fallbackNames.forEach(fn => {
                    if (!merged.find(v => v.name === fn.name)) {
                        merged.push({ name: fn.name, lang: fn.lang });
                    }
                });
                setAvailableVoices(merged);
            };
        }
    };

    // Helper function to determine voice gender
    const getVoiceGender = (voiceName) => {
        const name = voiceName.toLowerCase();
        
        // Known female voices
        const femaleNames = [
            'aria', 'zira', 'linda', 'heera', 'hazel', 'susan', 'karen', 
            'victoria', 'samantha', 'emma', 'salli', 'joanna', 'ivy', 
            'kimberly', 'kendra', 'natasha', 'libby', 'francisca', 'elvira',
            'katja', 'denise', 'sylvie', 'emel', 'paulina', 'dalia', 
            'priya', 'nanami', 'tracy', 'hanna', 'elsa', 'ekaterina', 'hayley', 'sunhi'
        ];
        
        // Known male voices
        const maleNames = [
            'guy', 'david', 'mark', 'jacob', 'george', 'ryan', 'james', 
            'daniel', 'matthew', 'tony', 'roger', 'brian', 'eric', 
            'andy', 'connor', 'andrew', 'christopher'
        ];
        
        // Check if name contains any known female name
        if (femaleNames.some(fn => name.includes(fn))) return 'female';
        if (maleNames.some(mn => name.includes(mn))) return 'male';
        
        // Fallback: check for explicit markers
        if (name.includes('female')) return 'female';
        if (name.includes('male')) return 'male';
        
        return 'unknown';
    };

    // Load context information (location, weather, time)
    const loadContextInfo = async () => {
        try {
            const position = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject);
            });

            const { latitude, longitude } = position.coords;
            const response = await axios.get(`${API_URL}/weather?lat=${latitude}&lon=${longitude}`);
            
            if (response.data.success) {
                const now = new Date();
                setContextInfo({
                    location: response.data.data.location,
                    weather: {
                        condition: response.data.data.condition,
                        temperature: response.data.data.temperature_celsius
                    },
                    time: {
                        hour: now.getHours(),
                        minute: now.getMinutes(),
                        formatted: now.toLocaleTimeString('en-US', { 
                            hour: '2-digit', 
                            minute: '2-digit',
                            hour12: true 
                        })
                    },
                    date: now.toLocaleDateString('en-US', { 
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })
                });
            }
        } catch (error) {
            console.log('Could not load context info:', error);
            // Set default time info even if location fails
            const now = new Date();
            setContextInfo({
                time: {
                    hour: now.getHours(),
                    minute: now.getMinutes(),
                    formatted: now.toLocaleTimeString('en-US', { 
                        hour: '2-digit', 
                        minute: '2-digit',
                        hour12: true 
                    })
                },
                date: now.toLocaleDateString('en-US', { 
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                })
            });
        }
    };

    // Load available topics
    const loadTopics = async () => {
        try {
            const response = await axios.get(`${API_URL}/api/speaking-practice/topics`);
            console.log('Topics loaded:', response.data);
            if (response.data.success) {
                setTopics(response.data.topics);
                console.log('Total topics:', response.data.topics.length);
            }
        } catch (error) {
            console.error('Failed to load topics:', error);
        }
    };

    // Load practice history
    const loadHistory = async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                console.warn('No token found in localStorage');
                setAuthError(true);
                return;
            }
            
            console.log('📡 Fetching history from:', `${API_URL}/api/speaking-practice/history`);
            const response = await axios.get(`${API_URL}/api/speaking-practice/history`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            console.log('📥 History API response:', response.data);
            console.log('📊 Sessions array:', response.data.sessions);
            
            if (response.data.success) {
                const sessions = response.data.sessions || [];
                console.log(`✅ Loaded ${sessions.length} history sessions`);
                sessions.forEach((s, i) => {
                    console.log(`  [${i}] ID: ${s.id}, Topic: ${s.topic}, Audio: ${s.audio_url ? '✓' : '✗'}`);
                });
                setHistory(sessions);
                setAuthError(false);
            } else {
                console.warn('⚠️ API returned success: false');
                setHistory([]);
            }
        } catch (error) {
            console.error('❌ Failed to load history:', error);
            console.error('Error details:', error.response?.data);
            if (error.response?.status === 401) {
                console.error('Token expired or invalid. Please login again.');
                setAuthError(true);
                // Auto redirect after 3 seconds
                setTimeout(() => {
                    window.location.href = '/login';
                }, 3000);
            }
        }
    };

    const deleteHistorySession = async (sessionId) => {
        if (!window.confirm('Are you sure you want to delete this recording?')) {
            return;
        }
        
        try {
            const token = localStorage.getItem('token');
            await axios.delete(`${API_URL}/api/speaking-practice/sessions/${sessionId}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            
            // Reload history
            await loadHistory();
            alert('Recording deleted successfully!');
        } catch (error) {
            console.error('Error deleting session:', error);
            alert('Failed to delete recording');
        }
    };

    const toggleHistoryAudio = (sessionId, audioUrl) => {
        const audioElement = document.getElementById(`history-audio-${sessionId}`);
        
        if (playingAudioId === sessionId) {
            // Pause current audio
            audioElement.pause();
            setPlayingAudioId(null);
        } else {
            // Pause any currently playing audio
            if (playingAudioId) {
                const currentAudio = document.getElementById(`history-audio-${playingAudioId}`);
                if (currentAudio) currentAudio.pause();
            }
            
            // Play this audio
            audioElement.play();
            setPlayingAudioId(sessionId);
        }
    };

    // Start recording
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm'
            });

            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const audioUrl = URL.createObjectURL(audioBlob);
                setAudioBlob(audioBlob);
                setAudioURL(audioUrl);
                
                // Stop all tracks
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
        } catch (error) {
            console.error('Failed to start recording:', error);
            alert('Failed to access microphone. Please check permissions.');
        }
    };

    // Stop recording
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    // Submit recording for analysis
    const submitRecording = async () => {
        if (!audioBlob) {
            alert('Please record audio first');
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('audio', audioBlob, 'recording.webm');
        formData.append('practiceMode', practiceMode);
        formData.append('voiceGender', voiceGender);
        
        // Add question context (optional - can practice without topic)
        if (selectedTopic) {
            formData.append('topic', selectedTopic.title);
        } else {
            formData.append('topic', 'General English Practice');
        }
        if (currentQuestions.length > 0 && currentQuestions[currentQuestionIndex]) {
            formData.append('question', currentQuestions[currentQuestionIndex]);
        } else {
            formData.append('question', 'Tell me about yourself or any topic you like');
        }

        // Add context information
        if (contextInfo) {
            formData.append('context', JSON.stringify({
                location: contextInfo.location,
                weather: contextInfo.weather,
                time: contextInfo.time,
                date: contextInfo.date
            }));
        }

        try {
            const token = localStorage.getItem('token');
            const response = await axios.post(
                `${API_URL}/api/speaking-practice/submit`,
                formData,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data'
                    }
                }
            );

            if (response.data.success) {
                const transcriptionText = response.data.transcription;
                
                console.log('✅ Recording submitted successfully!');
                console.log('📝 Transcription:', transcriptionText);
                console.log('📊 Session ID:', response.data.sessionId);
                
                // Check if response is too short (less than 2 sentences)
                const sentenceCount = transcriptionText.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
                
                if (sentenceCount < 2) {
                    alert('⚠️ Your response is too short (less than 2 sentences). Please provide a longer answer to receive scoring.');
                    setTranscription(transcriptionText);
                    setAnalysis(null); // Don't show analysis/scores
                    setTeacherResponse(null);
                    setLoading(false);
                    return;
                }
                
                // Store recording and feedback for this question
                const questionKey = currentQuestionIndex;
                setQuestionRecordings(prev => ({
                    ...prev,
                    [questionKey]: {
                        audioURL,
                        audioBlob,
                        transcription: transcriptionText
                    }
                }));
                
                setQuestionFeedbacks(prev => ({
                    ...prev,
                    [questionKey]: {
                        transcription: transcriptionText,
                        analysis: response.data.analysis,
                        teacherResponse: response.data.teacherResponse
                    }
                }));
                
                setTranscription(transcriptionText);
                setAnalysis(response.data.analysis);
                setTeacherResponse(response.data.teacherResponse);
                
                // Speak the teacher's response
                if (response.data.teacherResponse.text) {
                    speakText(response.data.teacherResponse.text);
                }

                // Reload history
                console.log('🔄 Reloading history after submit...');
                await loadHistory();
            }
        } catch (error) {
            console.error('Failed to submit recording:', error);
            alert('Failed to process your speech. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Save recording without analysis
    const saveRecording = async () => {
        if (!audioBlob) {
            alert('Please record audio first');
            return;
        }

        setLoading(true);
        const formData = new FormData();
        formData.append('audio', audioBlob, 'recording.webm');
        formData.append('practiceMode', practiceMode);
        formData.append('saveOnly', 'true'); // Flag to indicate save without analysis
        
        // Add question context (optional)
        if (selectedTopic) {
            formData.append('topic', selectedTopic.title);
        } else {
            formData.append('topic', 'Saved Practice Recording');
        }
        if (currentQuestions.length > 0 && currentQuestions[currentQuestionIndex]) {
            formData.append('question', currentQuestions[currentQuestionIndex]);
        }

        try {
            const token = localStorage.getItem('token');
            const response = await axios.post(
                `${API_URL}/api/speaking-practice/save`,
                formData,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data'
                    }
                }
            );

            if (response.data.success) {
                console.log('✅ Recording saved successfully (no analysis)!');
                console.log('📝 Session ID:', response.data.sessionId);
                alert('✅ Recording saved successfully!');
                
                // Reload history
                console.log('🔄 Reloading history after save...');
                await loadHistory();
                
                // Reset recording
                resetRecording();
            }
        } catch (error) {
            console.error('Failed to save recording:', error);
            alert('Failed to save recording. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Text-to-speech
    const speakText = (text) => {
        if (!text) return;

        // Cancel any ongoing speech
        synthRef.current.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        
        // Select voice based on user selection
        const voices = synthRef.current.getVoices();
        let selectedVoice;
        
        console.log('Selected voice name:', selectedVoiceName);
        console.log('Selected gender:', voiceGender);
        
        // If user selected specific voice
        if (selectedVoiceName !== 'auto') {
            selectedVoice = voices.find(voice => voice.name === selectedVoiceName);
            console.log('Using specific voice:', selectedVoiceName);
        }
        
        // Fallback to gender-based selection
        if (!selectedVoice) {
            if (voiceGender === 'female') {
                // Female voices
                selectedVoice = voices.find(voice => 
                    voice.lang.startsWith('en') && 
                    (voice.name.toLowerCase().includes('female') ||
                     voice.name.includes('Samantha') || 
                     voice.name.includes('Karen') || 
                     voice.name.includes('Victoria') ||
                     voice.name.includes('Susan') ||
                     voice.name.includes('Zira'))
                );
                if (!selectedVoice) {
                    selectedVoice = voices.find(voice => 
                        voice.lang.startsWith('en') && 
                        !voice.name.toLowerCase().includes('male') &&
                        !voice.name.includes('David') &&
                        !voice.name.includes('James')
                    );
                }
            } else {
                // Male voices
                selectedVoice = voices.find(voice => 
                    voice.lang.startsWith('en') && 
                    !voice.name.toLowerCase().includes('female') &&
                    (voice.name.toLowerCase().includes('male') || 
                     voice.name.includes('David') || 
                     voice.name.includes('James') ||
                     voice.name.includes('Daniel') ||
                     voice.name.includes('George'))
                );
                if (!selectedVoice) {
                    selectedVoice = voices.find(voice => 
                        voice.lang.startsWith('en') && 
                        !voice.name.toLowerCase().includes('female') &&
                        !voice.name.includes('Samantha') &&
                        !voice.name.includes('Karen')
                    );
                }
            }
        }

        if (selectedVoice) {
            utterance.voice = selectedVoice;
            console.log('Using voice:', selectedVoice.name);
        }

        utterance.rate = speechRate; // Use state speech rate
        utterance.pitch = voiceGender === 'female' ? 1.1 : 0.9; // Female higher, male lower
        utterance.volume = 1.0;

        utterance.onstart = () => {
            console.log('Speech started');
            setIsSpeaking(true);
        };
        utterance.onend = () => {
            console.log('Speech ended');
            setIsSpeaking(false);
        };
        utterance.onerror = (e) => {
            console.log('Speech error:', e);
            setIsSpeaking(false);
        };

        synthRef.current.speak(utterance);
    };

    // Stop speaking
    const stopSpeaking = () => {
        synthRef.current.cancel();
        setIsSpeaking(false);
    };

    // Play sample answer with voice
    const playSampleAnswer = () => {
        if (!sampleAnswer) return;

        // Stop any ongoing speech
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
            setIsPlayingSample(false);
            // Small delay to ensure cancellation completes
            setTimeout(() => {
                startSampleSpeech();
            }, 100);
        } else {
            startSampleSpeech();
        }
    };

    const startSampleSpeech = () => {
        const utterance = new SpeechSynthesisUtterance(sampleAnswer);
        
        // Select voice based on user selection (same as speakText)
        const voices = synthRef.current.getVoices();
        let selectedVoice;
        
        console.log('Sample - Selected voice name:', selectedVoiceName);
        console.log('Sample - Selected gender:', voiceGender);
        
        // If user selected specific voice
        if (selectedVoiceName !== 'auto') {
            selectedVoice = voices.find(voice => voice.name === selectedVoiceName);
            console.log('Sample - Using specific voice:', selectedVoiceName);
        }
        
        // Fallback to gender-based selection using getVoiceGender helper
        if (!selectedVoice) {
            if (voiceGender === 'female') {
                selectedVoice = voices.find(voice => 
                    voice.lang.startsWith('en') && 
                    getVoiceGender(voice.name) === 'female'
                );
            } else {
                selectedVoice = voices.find(voice => 
                    voice.lang.startsWith('en') && 
                    getVoiceGender(voice.name) === 'male'
                );
            }
        }
        
        // Final fallback to any English voice
        if (!selectedVoice) {
            selectedVoice = voices.find(voice => voice.lang.startsWith('en'));
        }

        if (selectedVoice) {
            utterance.voice = selectedVoice;
            console.log('Sample using voice:', selectedVoice.name);
        }

        utterance.rate = speechRate * 0.95; // Slightly slower than normal for learning
        utterance.pitch = voiceGender === 'female' ? 1.1 : 0.9;
        utterance.volume = 1.0;

        utterance.onstart = () => {
            console.log('Sample speech started');
            setIsPlayingSample(true);
            setCurrentUtterance(utterance);
        };
        utterance.onend = () => {
            console.log('Sample speech ended');
            setIsPlayingSample(false);
            setCurrentUtterance(null);
        };
        utterance.onerror = (e) => {
            console.log('Sample speech error:', e);
            setIsPlayingSample(false);
            setCurrentUtterance(null);
        };

        synthRef.current.speak(utterance);
    };

    // Restart speech with new rate when slider changes during playback
    useEffect(() => {
        if (isPlayingSample && currentUtterance && sampleAnswer) {
            console.log('Speech rate changed to:', speechRate, '- restarting speech');
            // Cancel current speech
            synthRef.current.cancel();
            // Small delay to ensure cancellation completes
            const timeoutId = setTimeout(() => {
                if (sampleAnswer) { // Check again after delay
                    startSampleSpeech();
                }
            }, 150);
            
            return () => clearTimeout(timeoutId);
        }
    }, [speechRate]); // Only speechRate as dependency

    // Stop sample answer playback
    const stopSampleAnswer = () => {
        console.log('Stopping sample speech');
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
        }
        synthRef.current.cancel();
        setIsPlayingSample(false);
        setCurrentUtterance(null);
    };

    // Toggle hint visibility - fetch sample when showing
    const toggleHint = async () => {
        if (!showHint) {
            // Fetch sample answer khi bấm Show Hint
            if (currentQuestions.length > 0 && currentQuestions[currentQuestionIndex]) {
                await fetchSampleAnswerForQuestion(currentQuestions[currentQuestionIndex], selectedTopic);
            }
            setShowHint(true);
        } else {
            // Hide hint
            setShowHint(false);
        }
    };

    // Highlight keywords in sample answer
    const highlightKeywords = (text) => {
        if (!text) return text;
        
        // Discourse markers (linking words) - highlighted in red
        const discourseMarkers = [
            'well', 'actually', 'to be honest', 'personally', 'in my opinion',
            'I think', 'I believe', 'for instance', 'for example', 'however',
            'moreover', 'furthermore', 'nevertheless', 'on the other hand', 'besides', 'in addition',
            'first of all', 'secondly', 'finally', 'in conclusion', 'to sum up'
        ];

        // Vocabulary list: prioritize sample vocabulary, then topic vocabulary, then fallback
        let vocabularyWords = [];
        
        // First priority: vocabulary extracted from current sample answer
        if (sampleVocabulary && sampleVocabulary.length > 0) {
            vocabularyWords = sampleVocabulary.map(w => ({ 
                word: w.word || w, 
                ipa: w.ipa || '', 
                level: w.level || '' 
            }));
            console.log('Using sample vocabulary:', vocabularyWords.length, 'words');
        }
        // Second priority: topic-specific vocabulary from selectedTopic
        else if (selectedTopic && (selectedTopic.vocabulary || selectedTopic.keywords)) {
            const list = selectedTopic.vocabulary || selectedTopic.keywords;
            vocabularyWords = list.map(w => ({ word: w.word || w, ipa: w.ipa || '', level: w.level || '' }));
        }
        // Fallback: comprehensive general vocabulary database
        else {
            // Comprehensive vocabulary database organized by topic categories
            vocabularyWords = [
                // Technology & Innovation
                { word: 'technology', ipa: '/tekˈnɒlədʒi/', level: 'B1' },
                { word: 'innovation', ipa: '/ˌɪnəˈveɪʃən/', level: 'B2' },
                { word: 'artificial intelligence', ipa: '/ˌɑːtɪfɪʃəl ɪnˈtelɪdʒəns/', level: 'C1' },
                { word: 'automation', ipa: '/ˌɔːtəˈmeɪʃən/', level: 'B2' },
                { word: 'digital transformation', ipa: '/ˈdɪdʒɪtəl trænsˌfɔːˈmeɪʃən/', level: 'C1' },
                { word: 'breakthrough', ipa: '/ˈbreɪkθruː/', level: 'B2' },
                { word: 'cutting-edge', ipa: '/ˌkʌtɪŋ ˈedʒ/', level: 'C1' },
                { word: 'revolutionary', ipa: '/ˌrevəˈluːʃəneri/', level: 'B2' },
                { word: 'sophisticated', ipa: '/səˈfɪstɪkeɪtɪd/', level: 'C1' },
                { word: 'implement', ipa: '/ˈɪmplɪment/', level: 'B2' },
                { word: 'integrate', ipa: '/ˈɪntɪɡreɪt/', level: 'B2' },
                { word: 'enhance', ipa: '/ɪnˈhɑːns/', level: 'B2' },
                
                // Environment & Sustainability
                { word: 'environment', ipa: '/ɪnˈvaɪrənmənt/', level: 'B1' },
                { word: 'sustainability', ipa: '/səˌsteɪnəˈbɪləti/', level: 'C1' },
                { word: 'climate change', ipa: '/ˈklaɪmət tʃeɪndʒ/', level: 'B2' },
                { word: 'pollution', ipa: '/pəˈluːʃən/', level: 'B1' },
                { word: 'conservation', ipa: '/ˌkɒnsəˈveɪʃən/', level: 'B2' },
                { word: 'renewable energy', ipa: '/rɪˌnjuːəbəl ˈenədʒi/', level: 'B2' },
                { word: 'carbon footprint', ipa: '/ˈkɑːbən ˈfʊtprɪnt/', level: 'C1' },
                { word: 'deforestation', ipa: '/diːˌfɒrɪˈsteɪʃən/', level: 'C1' },
                { word: 'biodiversity', ipa: '/ˌbaɪəʊdaɪˈvɜːsəti/', level: 'C1' },
                { word: 'ecosystem', ipa: '/ˈiːkəʊsɪstəm/', level: 'B2' },
                { word: 'preserve', ipa: '/prɪˈzɜːv/', level: 'B2' },
                { word: 'mitigate', ipa: '/ˈmɪtɪɡeɪt/', level: 'C1' },
                
                // Education & Learning
                { word: 'education', ipa: '/ˌedʒuˈkeɪʃən/', level: 'B1' },
                { word: 'curriculum', ipa: '/kəˈrɪkjələm/', level: 'B2' },
                { word: 'pedagogy', ipa: '/ˈpedəɡɒdʒi/', level: 'C1' },
                { word: 'comprehensive', ipa: '/ˌkɒmprɪˈhensɪv/', level: 'B2' },
                { word: 'acquire knowledge', ipa: '/əˈkwaɪə ˈnɒlɪdʒ/', level: 'B2' },
                { word: 'critical thinking', ipa: '/ˈkrɪtɪkəl ˈθɪŋkɪŋ/', level: 'C1' },
                { word: 'analytical skills', ipa: '/ˌænəˈlɪtɪkəl skɪlz/', level: 'B2' },
                { word: 'memorization', ipa: '/ˌmeməraɪˈzeɪʃən/', level: 'B2' },
                { word: 'methodology', ipa: '/ˌmeθəˈdɒlədʒi/', level: 'C1' },
                { word: 'facilitate', ipa: '/fəˈsɪlɪteɪt/', level: 'C1' },
                { word: 'cultivate', ipa: '/ˈkʌltɪveɪt/', level: 'B2' },
                { word: 'broaden horizons', ipa: '/ˈbrɔːdən həˈraɪzənz/', level: 'C1' },
                
                // Health & Wellbeing
                { word: 'health', ipa: '/helθ/', level: 'A2' },
                { word: 'wellbeing', ipa: '/ˈwelbiːɪŋ/', level: 'B2' },
                { word: 'mental health', ipa: '/ˈmentəl helθ/', level: 'B2' },
                { word: 'physical fitness', ipa: '/ˈfɪzɪkəl ˈfɪtnəs/', level: 'B1' },
                { word: 'lifestyle', ipa: '/ˈlaɪfstaɪl/', level: 'B1' },
                { word: 'nutritious', ipa: '/njuːˈtrɪʃəs/', level: 'B2' },
                { word: 'balanced diet', ipa: '/ˈbælənst ˈdaɪət/', level: 'B1' },
                { word: 'sedentary', ipa: '/ˈsedəntəri/', level: 'C1' },
                { word: 'preventive care', ipa: '/prɪˈventɪv keə/', level: 'B2' },
                { word: 'immune system', ipa: '/ɪˈmjuːn ˈsɪstəm/', level: 'B2' },
                { word: 'maintain', ipa: '/meɪnˈteɪn/', level: 'B1' },
                { word: 'alleviate', ipa: '/əˈliːvieɪt/', level: 'C1' },
                
                // Society & Culture
                { word: 'society', ipa: '/səˈsaɪəti/', level: 'B1' },
                { word: 'community', ipa: '/kəˈmjuːnəti/', level: 'B1' },
                { word: 'cultural diversity', ipa: '/ˈkʌltʃərəl daɪˈvɜːsəti/', level: 'B2' },
                { word: 'tradition', ipa: '/trəˈdɪʃən/', level: 'B1' },
                { word: 'contemporary', ipa: '/kənˈtempərəri/', level: 'C1' },
                { word: 'generation gap', ipa: '/ˌdʒenəˈreɪʃən ɡæp/', level: 'B2' },
                { word: 'social cohesion', ipa: '/ˈsəʊʃəl kəʊˈhiːʒən/', level: 'C1' },
                { word: 'multiculturalism', ipa: '/ˌmʌltiˈkʌltʃərəlɪzəm/', level: 'C1' },
                { word: 'heritage', ipa: '/ˈherɪtɪdʒ/', level: 'B2' },
                { word: 'preserve traditions', ipa: '/prɪˈzɜːv trəˈdɪʃənz/', level: 'B2' },
                { word: 'embrace', ipa: '/ɪmˈbreɪs/', level: 'B2' },
                { word: 'foster', ipa: '/ˈfɒstə/', level: 'C1' },
                
                // Work & Career
                { word: 'career', ipa: '/kəˈrɪə/', level: 'B1' },
                { word: 'employment', ipa: '/ɪmˈplɔɪmənt/', level: 'B2' },
                { word: 'productivity', ipa: '/ˌprɒdʌkˈtɪvəti/', level: 'B2' },
                { word: 'work-life balance', ipa: '/wɜːk laɪf ˈbæləns/', level: 'B2' },
                { word: 'professional development', ipa: '/prəˈfeʃənəl dɪˈveləpmənt/', level: 'C1' },
                { word: 'entrepreneurship', ipa: '/ˌɒntrəprəˈnɜːʃɪp/', level: 'C1' },
                { word: 'collaboration', ipa: '/kəˌlæbəˈreɪʃən/', level: 'B2' },
                { word: 'teamwork', ipa: '/ˈtiːmwɜːk/', level: 'B1' },
                { word: 'motivation', ipa: '/ˌməʊtɪˈveɪʃən/', level: 'B2' },
                { word: 'achieve goals', ipa: '/əˈtʃiːv ɡəʊlz/', level: 'B1' },
                { word: 'pursue', ipa: '/pəˈsjuː/', level: 'B2' },
                { word: 'strive', ipa: '/straɪv/', level: 'C1' },
                
                // General Academic & Descriptive
                { word: 'significant', ipa: '/sɪɡˈnɪfɪkənt/', level: 'B2' },
                { word: 'considerable', ipa: '/kənˈsɪdərəbəl/', level: 'B2' },
                { word: 'substantial', ipa: '/səbˈstænʃəl/', level: 'C1' },
                { word: 'perspective', ipa: '/pəˈspektɪv/', level: 'B2' },
                { word: 'aspect', ipa: '/ˈæspekt/', level: 'B2' },
                { word: 'phenomenon', ipa: '/fəˈnɒmɪnən/', level: 'C1' },
                { word: 'characteristic', ipa: '/ˌkærəktəˈrɪstɪk/', level: 'C1' },
                { word: 'fundamental', ipa: '/ˌfʌndəˈmentəl/', level: 'C1' },
                { word: 'essential', ipa: '/ɪˈsenʃəl/', level: 'B2' },
                { word: 'crucial', ipa: '/ˈkruːʃəl/', level: 'B2' },
                { word: 'inevitable', ipa: '/ɪnˈevɪtəbəl/', level: 'C1' },
                { word: 'remarkable', ipa: '/rɪˈmɑːkəbəl/', level: 'B2' },
                { word: 'fascinating', ipa: '/ˈfæsɪneɪtɪŋ/', level: 'B2' },
                { word: 'extraordinary', ipa: '/ɪkˈstrɔːdɪnəri/', level: 'C1' },
                
                // Verbs - Actions & Processes
                { word: 'contribute', ipa: '/kənˈtrɪbjuːt/', level: 'B2' },
                { word: 'demonstrate', ipa: '/ˈdemənstreɪt/', level: 'B2' },
                { word: 'illustrate', ipa: '/ˈɪləstreɪt/', level: 'B2' },
                { word: 'emphasize', ipa: '/ˈemfəsaɪz/', level: 'B2' },
                { word: 'highlight', ipa: '/ˈhaɪlaɪt/', level: 'B2' },
                { word: 'acknowledge', ipa: '/əkˈnɒlɪdʒ/', level: 'B2' },
                { word: 'recognize', ipa: '/ˈrekəɡnaɪz/', level: 'B2' },
                { word: 'address', ipa: '/əˈdres/', level: 'B2' },
                { word: 'tackle', ipa: '/ˈtækəl/', level: 'B2' },
                { word: 'overcome', ipa: '/ˌəʊvəˈkʌm/', level: 'B2' },
                { word: 'encounter', ipa: '/ɪnˈkaʊntə/', level: 'B2' },
                { word: 'establish', ipa: '/ɪˈstæblɪʃ/', level: 'B2' },
                { word: 'accomplish', ipa: '/əˈkʌmplɪʃ/', level: 'B2' },
                { word: 'transform', ipa: '/trænsˈfɔːm/', level: 'B2' },
                { word: 'influence', ipa: '/ˈɪnfluəns/', level: 'B2' },
                
                // Common Phrases & Collocations
                { word: 'in-depth understanding', ipa: '/ɪn depθ ˌʌndəˈstændɪŋ/', level: 'C1' },
                { word: 'practical application', ipa: '/ˈpræktɪkəl ˌæplɪˈkeɪʃən/', level: 'B2' },
                { word: 'long-term impact', ipa: '/lɒŋ tɜːm ˈɪmpækt/', level: 'B2' },
                { word: 'widespread adoption', ipa: '/ˈwaɪdspred əˈdɒpʃən/', level: 'C1' },
                { word: 'underlying cause', ipa: '/ˌʌndəˈlaɪɪŋ kɔːz/', level: 'C1' },
                { word: 'adverse effect', ipa: '/ˈædvɜːs ɪˈfekt/', level: 'C1' },
                { word: 'mutual understanding', ipa: '/ˈmjuːtʃuəl ˌʌndəˈstændɪŋ/', level: 'B2' },
                { word: 'overall effectiveness', ipa: '/ˈəʊvərɔːl ɪˈfektɪvnəs/', level: 'B2' }
            ];
        }

        // Good grammar patterns to highlight with red underline
        const grammarPatterns = [
            /not only\s+[\s\S]{0,60}?\s+but also/gi,
            /as well as/gi,
            /despite\s+\w+/gi,
            /although\s+[\s\S]{0,60}?/gi,
            /\bwho\b|\bwhich\b|\bthat\b/gi, // relative clauses
            /\bif I had\b|\bif I were\b/gi,
            /\bwould have\b|\bcould have\b/gi
        ];
        
        let highlightedText = text;
        const highlightedPositions = []; // Track positions to avoid overlap

        // Helper to check if position is already highlighted
        const isOverlapping = (start, end) => {
            return highlightedPositions.some(([s, e]) => 
                (start >= s && start < e) || (end > s && end <= e) || (start <= s && end >= e)
            );
        };

        // 1) Highlight grammar patterns first (red underline)
        grammarPatterns.forEach(pattern => {
            let match;
            const regex = new RegExp(pattern.source, pattern.flags);
            while ((match = regex.exec(text)) !== null) {
                if (!isOverlapping(match.index, match.index + match[0].length)) {
                    highlightedPositions.push([match.index, match.index + match[0].length]);
                }
            }
        });
        grammarPatterns.forEach(pattern => {
            highlightedText = highlightedText.replace(pattern, (match) => `<span class="grammar-highlight">${match}</span>`);
        });

        // 2) Highlight discourse markers (red color) - avoid already highlighted text
        discourseMarkers.forEach(keyword => {
            const regex = new RegExp(`(?![^<]*>)\\b${keyword}\\b`, 'gi');
            highlightedText = highlightedText.replace(regex, (match) => `<span class="discourse-marker">${match}</span>`);
        });

        // 3) Highlight vocabulary words (purple with IPA tooltip)
        vocabularyWords.forEach(({ word, ipa, level }) => {
            if (!word) return;
            const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(`(?![^<]*>)\\b${escaped}\\b`, 'gi');
            highlightedText = highlightedText.replace(regex, (match) => 
                `<span class="vocab-word" data-ipa="${ipa}" data-level="${level}">${match}<span class="vocab-info"><span class="vocab-level">${level}</span><span class="vocab-ipa">${ipa}</span></span></span>`
            );
        });

        return highlightedText;
    };

    // Reset recording
    const resetRecording = () => {
        setAudioBlob(null);
        setAudioURL('');
        setTranscription('');
        setAnalysis(null);
        setTeacherResponse(null);
        audioChunksRef.current = [];
    };

    // Generate 3 questions from topic
    const generateQuestionsFromTopic = (topic) => {
        if (!topic || !topic.sample_questions || topic.sample_questions.length === 0) {
            // Generate generic questions if sample_questions is not available
            return [
                `Tell me about your experience with ${topic.title || 'this topic'}.`,
                `What do you think about ${topic.title || 'this subject'}?`,
                `Can you describe a situation related to ${topic.title || 'this'}?`
            ];
        }
        
        // Use sample questions from topic, take up to 3
        const questions = [...topic.sample_questions];
        
        // If less than 3, generate more
        while (questions.length < 3) {
            questions.push(`Share your thoughts on ${topic.title}.`);
        }
        
        return questions.slice(0, 3);
    };

    // Select random topic and generate questions
    const selectRandomTopic = async () => {
        if (topics.length > 0) {
            const randomTopic = topics[Math.floor(Math.random() * topics.length)];
            setSelectedTopic(randomTopic);
            
            // Reset hint and sample
            setShowHint(false);
            setSampleAnswer(null);
            
            // Generate 3 questions
            const questions = generateQuestionsFromTopic(randomTopic);
            setCurrentQuestions(questions);
            setCurrentQuestionIndex(0);
            
            // Reset recordings and feedbacks
            setQuestionRecordings({});
            setQuestionFeedbacks({});
            resetRecording();
        }
    };

    // Handle topic selection with question generation
    const handleTopicSelect = async (topic) => {
        setSelectedTopic(topic);
        
        // Reset hint and sample
        setShowHint(false);
        setSampleAnswer(null);
        
        // Generate 3 questions
        const questions = generateQuestionsFromTopic(topic);
        setCurrentQuestions(questions);
        setCurrentQuestionIndex(0);
        
        // Reset recordings and feedbacks
        setQuestionRecordings({});
        setQuestionFeedbacks({});
        resetRecording();
        setCurrentTab('practice');
    };

    // Generate sample answer for specific question
    const fetchSampleAnswerForQuestion = async (question, topic = selectedTopic) => {
        if (!topic) return;
        
        console.log('Fetching sample answer for question:', question);
        setIsLoadingSample(true);
        setShowHint(false); // Hide hint while loading
        
        try {
            const token = localStorage.getItem('token');
            const response = await axios.post(
                `${API_URL}/api/speaking-practice/generate-sample`,
                {
                    topic: topic.title,
                    question: question,
                    difficulty: topic.difficulty_level || 'intermediate'
                },
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            
            if (response.data.success && response.data.sample_answer) {
                setSampleAnswer(response.data.sample_answer);
                setSampleVocabulary(response.data.vocabulary || []);
                console.log('Sample answer and vocabulary loaded:', response.data.vocabulary?.length || 0, 'words');
            } else {
                // Fallback
                setSampleAnswer(`Well, ${question} That's an interesting question. From my perspective, I'd say that this topic is quite fascinating to discuss. For instance, I've had several experiences that shaped my opinion on this matter.`);
                setSampleVocabulary([]);
            }
        } catch (error) {
            console.error('Failed to fetch sample answer for question:', error);
            // Fallback on error
            setSampleAnswer(`Well, ${question} That's an interesting question. From my perspective, I'd say that this topic is quite fascinating to discuss. For instance, I've had several experiences that shaped my opinion on this matter.`);
        } finally {
            setIsLoadingSample(false);
        }
    };

    // Navigate between questions
    const goToNextQuestion = () => {
        if (currentQuestionIndex < currentQuestions.length - 1) {
            const nextIndex = currentQuestionIndex + 1;
            setCurrentQuestionIndex(nextIndex);
            resetRecording();
            // Reset hint and sample for new question
            setShowHint(false);
            setSampleAnswer(null);
        }
    };

    const goToPreviousQuestion = () => {
        if (currentQuestionIndex > 0) {
            const prevIndex = currentQuestionIndex - 1;
            setCurrentQuestionIndex(prevIndex);
            resetRecording();
            // Reset hint and sample for new question
            setShowHint(false);
            setSampleAnswer(null);
        }
    };

    // Render score badge
    const renderScoreBadge = (score, label) => {
        let colorClass = 'score-low';
        if (score >= 7) colorClass = 'score-high';
        else if (score >= 5.5) colorClass = 'score-medium';

        return (
            <div className={`score-badge ${colorClass}`}>
                <div className="score-value">{score.toFixed(1)}</div>
                <div className="score-label">{label}</div>
            </div>
        );
    };

    return (
        <div className="speaking-practice-container">
            <div className="speaking-header">
                <h1>AI Speaking Practice</h1>
                <p>Practice English with AI Teacher - Get instant feedback on pronunciation, grammar & fluency</p>
            </div>

            {/* Authentication Error Alert */}
            {authError && (
                <div className="auth-error-alert">
                    <AlertCircle size={20} />
                    <div>
                        <strong>Authentication Error</strong>
                        <p>Your session has expired. Please <a href="/login">login again</a> to continue.</p>
                    </div>
                </div>
            )}

            {/* Tabs */}
            <div className="tabs">
                <button 
                    className={`tab ${currentTab === 'practice' ? 'active' : ''}`}
                    onClick={() => setCurrentTab('practice')}
                >
                    <MessageCircle size={18} />
                    Practice
                </button>
                <button 
                    className={`tab ${currentTab === 'history' ? 'active' : ''}`}
                    onClick={() => setCurrentTab('history')}
                >
                    <TrendingUp size={18} />
                    History
                </button>
                <button 
                    className={`tab ${currentTab === 'topics' ? 'active' : ''}`}
                    onClick={() => setCurrentTab('topics')}
                >
                    <BookOpen size={18} />
                    Topics
                </button>
            </div>

            {/* Practice Tab */}
            {currentTab === 'practice' && (
                <div className="practice-content">
                    {/* Settings */}
                    <div className="settings-panel">                        {/* Context Info Display */}
                        {contextInfo && (
                            <div className="context-info-box">
                                <div className="context-item">
                                    <i className="bi bi-clock"></i>
                                    <span>{contextInfo.time.formatted} • {contextInfo.date}</span>
                                </div>
                                {contextInfo.location && contextInfo.weather && (
                                    <div className="context-item">
                                        <i className="bi bi-geo-alt"></i>
                                        <span>{contextInfo.location}</span>
                                        <i className="bi bi-cloud-sun"></i>
                                        <span>{contextInfo.weather.temperature}°C • {contextInfo.weather.condition}</span>
                                    </div>
                                )}
                            </div>
                        )}
                        <div className="setting-group">
                            <label>Practice Mode:</label>
                            <select 
                                value={practiceMode} 
                                onChange={(e) => setPracticeMode(e.target.value)}
                            >
                                <option value="conversation">Casual Conversation</option>
                                <option value="ielts_part1">IELTS Part 1</option>
                                <option value="ielts_part2">IELTS Part 2</option>
                                <option value="ielts_part3">IELTS Part 3</option>
                                <option value="pronunciation">Pronunciation Focus</option>
                                <option value="grammar">Grammar Focus</option>
                            </select>
                        </div>

                        <div className="setting-group">
                            <label>Voice Gender:</label>
                            <div className="voice-selector">
                                <button 
                                    className={`voice-btn ${voiceGender === 'female' ? 'active' : ''}`}
                                    onClick={() => { setVoiceGender('female'); setSelectedVoiceName('auto'); }}
                                >
                                    <User size={18} />
                                    Female
                                </button>
                                <button 
                                    className={`voice-btn ${voiceGender === 'male' ? 'active' : ''}`}
                                    onClick={() => { setVoiceGender('male'); setSelectedVoiceName('auto'); }}
                                >
                                    <UserCheck size={18} />
                                    Male
                                </button>
                            </div>
                        </div>

                        <div className="setting-group">
                            <label>Specific Voice (Optional):</label>
                            <select 
                                value={selectedVoiceName} 
                                onChange={(e) => setSelectedVoiceName(e.target.value)}
                                className="voice-select"
                            >
                                <option value="auto">Auto (Best Available)</option>
                                {voiceGender === 'female' && (
                                    <>
                                        <optgroup label="🇺🇸 Female - US English">
                                            {availableVoices
                                                .filter(v => v.lang.startsWith('en-US') && getVoiceGender(v.name) === 'female')
                                                .map(voice => (
                                                    <option key={voice.name} value={voice.name}>
                                                        {voice.name.replace(/Microsoft |Google |Online |Desktop |\(Natural\)/gi, '').trim()}
                                                    </option>
                                                ))
                                            }
                                        </optgroup>
                                        <optgroup label="🇬🇧 Female - UK English">
                                            {availableVoices
                                                .filter(v => v.lang.startsWith('en-GB') && getVoiceGender(v.name) === 'female')
                                                .map(voice => (
                                                    <option key={voice.name} value={voice.name}>
                                                        {voice.name.replace(/Microsoft |Google |Online |Desktop |\(Natural\)/gi, '').trim()}
                                                    </option>
                                                ))
                                            }
                                        </optgroup>
                                        <optgroup label="Female - Other English">
                                            {availableVoices
                                                .filter(v => v.lang.startsWith('en-') && 
                                                    !v.lang.startsWith('en-US') && 
                                                    !v.lang.startsWith('en-GB') &&
                                                    getVoiceGender(v.name) === 'female')
                                                .map(voice => (
                                                    <option key={voice.name} value={voice.name}>
                                                        {voice.lang.split('-')[1]} - {voice.name.replace(/Microsoft |Google |Online |Desktop |\(Natural\)/gi, '').trim()}
                                                    </option>
                                                ))
                                            }
                                        </optgroup>
                                    </>
                                )}
                                {voiceGender === 'male' && (
                                    <>
                                        <optgroup label="🇺🇸 Male - US English">
                                            {availableVoices
                                                .filter(v => v.lang.startsWith('en-US') && getVoiceGender(v.name) === 'male')
                                                .map(voice => (
                                                    <option key={voice.name} value={voice.name}>
                                                        {voice.name.replace(/Microsoft |Google |Online |Desktop |\(Natural\)/gi, '').trim()}
                                                    </option>
                                                ))
                                            }
                                        </optgroup>
                                        <optgroup label="🇬🇧 Male - UK English">
                                            {availableVoices
                                                .filter(v => v.lang.startsWith('en-GB') && getVoiceGender(v.name) === 'male')
                                                .map(voice => (
                                                    <option key={voice.name} value={voice.name}>
                                                        {voice.name.replace(/Microsoft |Google |Online |Desktop |\(Natural\)/gi, '').trim()}
                                                    </option>
                                                ))
                                            }
                                        </optgroup>
                                        <optgroup label="Male - Other English">
                                            {availableVoices
                                                .filter(v => v.lang.startsWith('en-') && 
                                                    !v.lang.startsWith('en-US') && 
                                                    !v.lang.startsWith('en-GB') &&
                                                    getVoiceGender(v.name) === 'male')
                                                .map(voice => (
                                                    <option key={voice.name} value={voice.name}>
                                                        {voice.lang.split('-')[1]} - {voice.name.replace(/Microsoft |Google |Online |Desktop |\(Natural\)/gi, '').trim()}
                                                    </option>
                                                ))
                                            }
                                        </optgroup>
                                    </>
                                )}
                            </select>
                        </div>

                        {selectedTopic && (
                            <div className="selected-topic">
                                <h4>{selectedTopic.title}</h4>
                                <p>{selectedTopic.description}</p>
                                
                                {/* Sample Answer Section - Only show when hint is active */}
                                {showHint && sampleAnswer && (
                                    <div className="sample-answer-box">
                                        <div className="sample-header">
                                            <Volume2 size={20} />
                                            <h5>Sample Answer</h5>
                                        </div>
                                        <p 
                                            className="sample-text" 
                                            dangerouslySetInnerHTML={{ __html: highlightKeywords(sampleAnswer) }}
                                        />
                                        <div className="sample-controls">
                                            {!isPlayingSample ? (
                                                <button 
                                                    onClick={playSampleAnswer}
                                                    className="btn-play-sample"
                                                >
                                                    <Volume2 size={18} />
                                                    Listen Native Voice ({voiceGender === 'male' ? 'Male' : 'Female'})
                                                </button>
                                            ) : (
                                                <button 
                                                    onClick={stopSampleAnswer}
                                                    className="btn-play-sample active"
                                                >
                                                    <VolumeX size={18} />
                                                    Stop
                                                </button>
                                            )}
                                        </div>
                                        <div className="speed-control-compact">
                                            <label>
                                                Speed: {speechRate.toFixed(1)}x
                                                {isPlayingSample && <span className="speed-live-indicator"> (adjusting...)</span>}
                                            </label>
                                            <div className="speed-slider-wrapper">
                                                <span className="speed-label-small">0.5x</span>
                                                <input 
                                                    type="range" 
                                                    min="0.5" 
                                                    max="2.0" 
                                                    step="0.1" 
                                                    value={speechRate}
                                                    onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
                                                    className="speed-slider-small"
                                                />
                                                <span className="speed-label-small">2.0x</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                
                                {/* Question Navigation */}
                                {currentQuestions.length > 0 && (
                                    <div className="question-navigator">
                                        <div className="question-counter">
                                            <span className="counter-label">Question</span>
                                            <span className="counter-value">{currentQuestionIndex + 1} / {currentQuestions.length}</span>
                                        </div>
                                        <div className="current-question">
                                            <BookOpen size={20} />
                                            <p>{currentQuestions[currentQuestionIndex]}</p>
                                        </div>
                                        <div className="question-nav-buttons">
                                            <button 
                                                onClick={goToPreviousQuestion}
                                                disabled={currentQuestionIndex === 0}
                                                className="btn-nav-question"
                                            >
                                                ← Previous
                                            </button>
                                            <button 
                                                onClick={goToNextQuestion}
                                                disabled={currentQuestionIndex === currentQuestions.length - 1}
                                                className="btn-nav-question"
                                            >
                                                Next →
                                            </button>
                                        </div>
                                    </div>
                                )}
                                
                                <div className="topic-action-buttons">
                                    <button 
                                        onClick={toggleHint} 
                                        className={`btn-hint ${showHint ? 'active' : ''} ${isLoadingSample ? 'loading' : ''}`}
                                        disabled={isLoadingSample}
                                    >
                                        {isLoadingSample ? 'Loading...' : showHint ? 'Hide Sample' : 'Show Hint'}
                                    </button>
                                    <button onClick={selectRandomTopic} className="btn-secondary">
                                        <RotateCcw size={16} />
                                        Change Topic
                                    </button>
                                </div>
                            </div>
                        )}
                        {!selectedTopic && (
                            <button onClick={selectRandomTopic} className="btn-secondary">
                                Get Random Topic
                            </button>
                        )}
                    </div>

                    {/* Recording Controls */}
                    <div className="recording-panel">
                        <div className="recording-controls">
                            {!isRecording ? (
                                <button 
                                    onClick={startRecording} 
                                    className="btn-record"
                                    disabled={loading}
                                >
                                    <Mic size={24} />
                                    Start Recording
                                </button>
                            ) : (
                                <button 
                                    onClick={stopRecording} 
                                    className="btn-stop"
                                >
                                    <MicOff size={24} />
                                    Stop Recording
                                </button>
                            )}

                            {isRecording && (
                                <div className="recording-indicator">
                                    <div className="pulse"></div>
                                    Recording...
                                </div>
                            )}
                        </div>

                        {audioURL && (
                            <div className="audio-player">
                                <audio src={audioURL} controls />
                                <div className="action-buttons-row">
                                    <button 
                                        onClick={submitRecording} 
                                        className="btn-action btn-analyze"
                                        disabled={loading}
                                    >
                                        {loading ? (
                                            <>Processing...</>
                                        ) : (
                                            <>
                                                <Send size={18} />
                                                Analyze Speech
                                            </>
                                        )}
                                    </button>
                                    <button 
                                        onClick={saveRecording} 
                                        className="btn-action btn-save"
                                        disabled={loading}
                                    >
                                        <BookOpen size={18} />
                                        Save
                                    </button>
                                    <button 
                                        onClick={resetRecording} 
                                        className="btn-action btn-reset-action"
                                        disabled={loading}
                                    >
                                        <RotateCcw size={18} />
                                        Reset
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Results */}
                    {analysis && (
                        <div className="results-panel">
                            {/* Off-Topic Warning */}
                            {analysis.off_topic && (
                                <div className="result-section off-topic-warning">
                                    <AlertCircle size={24} className="warning-icon" />
                                    <div>
                                        <h3>⚠️ Off-Topic Response</h3>
                                        <p className="warning-text">
                                            {analysis.topic_relevance_explanation || 
                                            'Your response does not address the given topic. All scores are 0.0. Please stay on topic.'}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {/* Transcription */}
                            <div className="result-section">
                                <h3>Your Speech</h3>
                                <p className="transcription">{transcription}</p>
                            </div>

                            {/* Scores */}
                            <div className="result-section">
                                <h3>Scores (IELTS Scale) - Assessed by IELTS Examiner</h3>
                                <p className="examiner-note">
                                    <strong>Strict IELTS Assessment:</strong> Scores are based on authentic IELTS band descriptors. 
                                    Most learners score 4.0-6.5. Off-topic responses receive 0.0.
                                </p>
                                <div className="scores-grid">
                                    {renderScoreBadge(analysis.scores.overall, 'Overall')}
                                    {renderScoreBadge(analysis.scores.pronunciation, 'Pronunciation')}
                                    {renderScoreBadge(analysis.scores.grammar, 'Grammar')}
                                    {renderScoreBadge(analysis.scores.fluency, 'Fluency')}
                                    {renderScoreBadge(analysis.scores.vocabulary, 'Vocabulary')}
                                </div>
                                
                                {/* Skills Priority & Scoring Justification */}
                                {analysis.skills_to_improve && (
                                    <div className="skills-priority">
                                        <h4> Priority Skills to Improve (Based on IELTS Band Descriptors):</h4>
                                        <div className="skills-list">
                                            {analysis.skills_to_improve.map((skill, idx) => (
                                                <div key={idx} className={`skill-item priority-${skill.priority.toLowerCase()}`}>
                                                    <span className="skill-priority">{skill.priority}</span>
                                                    <div className="skill-details">
                                                        <strong>{skill.skill_name}</strong>
                                                        <p className="current-level">Current: {skill.current_band} → Target: {skill.target_band}</p>
                                                        <p className="improvement-action">{skill.improvement_action}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Scoring Justification */}
                                {analysis.scoring_justification && (
                                    <div className="scoring-justification">
                                        <h4>Examiner's Scoring Rationale:</h4>
                                        <div className="justification-grid">
                                            {analysis.scoring_justification.pronunciation && (
                                                <div className="justification-item">
                                                    <strong>Pronunciation ({analysis.scores.pronunciation}):</strong>
                                                    <p>{analysis.scoring_justification.pronunciation}</p>
                                                </div>
                                            )}
                                            {analysis.scoring_justification.grammar && (
                                                <div className="justification-item">
                                                    <strong>Grammar ({analysis.scores.grammar}):</strong>
                                                    <p>{analysis.scoring_justification.grammar}</p>
                                                </div>
                                            )}
                                            {analysis.scoring_justification.fluency && (
                                                <div className="justification-item">
                                                    <strong>Fluency ({analysis.scores.fluency}):</strong>
                                                    <p>{analysis.scoring_justification.fluency}</p>
                                                </div>
                                            )}
                                            {analysis.scoring_justification.vocabulary && (
                                                <div className="justification-item">
                                                    <strong>Vocabulary ({analysis.scores.vocabulary}):</strong>
                                                    <p>{analysis.scoring_justification.vocabulary}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Corrected Text */}
                            {analysis.correctedText !== transcription && (
                                <div className="result-section">
                                    <h3>Corrected Version</h3>
                                    <p className="corrected-text">{analysis.correctedText}</p>
                                </div>
                            )}

                            {/* Pronunciation Errors */}
                            {analysis.pronunciationErrors && analysis.pronunciationErrors.length > 0 && (
                                <div className="result-section">
                                    <h3>Pronunciation Errors</h3>
                                    <div className="errors-list">
                                        {analysis.pronunciationErrors.map((error, idx) => (
                                            <div key={idx} className="error-item">
                                                <AlertCircle size={16} className="error-icon" />
                                                <div className="error-content">
                                                    <div>
                                                        <div className="error-header">
                                                            <strong>{error.word}</strong>
                                                            <button 
                                                                onClick={() => speakText(error.word)}
                                                                className="btn-speak-icon"
                                                                title={`Listen to pronunciation of "${error.word}"`}
                                                            >
                                                                {isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                                                            </button>
                                                            {error.difficulty && (
                                                                <span className={`difficulty-badge difficulty-${error.difficulty.toLowerCase()}`}>
                                                                    {error.difficulty}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p>
                                                            You said: "{error.incorrect}" → Correct: "{error.correct}"
                                                        </p>
                                                        {error.ipa && (
                                                            <p className="ipa">
                                                                IPA: {error.ipa}
                                                            </p>
                                                        )}
                                                        {error.tip && <p className="tip">{error.tip}</p>}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Grammar Errors */}
                            {analysis.grammarErrors && analysis.grammarErrors.length > 0 && (
                                <div className="result-section">
                                    <h3>Grammar Errors</h3>
                                    <div className="errors-list">
                                        {analysis.grammarErrors.map((error, idx) => (
                                            <div key={idx} className="error-item">
                                                <AlertCircle size={16} className="error-icon" />
                                                <div className="error-content">
                                                    <div className="error-header">
                                                        {error.grammar_type && (
                                                            <span className="grammar-type">{error.grammar_type}</span>
                                                        )}
                                                        {error.difficulty && (
                                                            <span className={`difficulty-badge difficulty-${error.difficulty.toLowerCase()}`}>
                                                                {error.difficulty}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p><strong>Error:</strong> {error.error}</p>
                                                    <p><strong>Correction:</strong> {error.correction}</p>
                                                    <p className="explanation">{error.explanation}</p>
                                                    {error.example && (
                                                        <p className="example">Example: {error.example}</p>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Vocabulary Analysis */}
                            {analysis.vocabulary_analysis && (
                                <div className="result-section vocabulary-analysis">
                                    <h3>Vocabulary Analysis</h3>
                                    <div className="vocab-level-badge">
                                        Overall Level: <span className={`level-${analysis.vocabulary_analysis.vocabulary_level?.toLowerCase()}`}>
                                            {analysis.vocabulary_analysis.vocabulary_level}
                                        </span>
                                    </div>
                                    <div className="vocab-breakdown">
                                        {analysis.vocabulary_analysis.basic_words_used && analysis.vocabulary_analysis.basic_words_used.length > 0 && (
                                            <div className="vocab-category vocab-basic">
                                                <h4>Basic (A1-A2):</h4>
                                                <div className="word-tags">
                                                    {analysis.vocabulary_analysis.basic_words_used.map((word, idx) => (
                                                        <span key={idx} className="word-tag">{word}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        {analysis.vocabulary_analysis.intermediate_words_used && analysis.vocabulary_analysis.intermediate_words_used.length > 0 && (
                                            <div className="vocab-category vocab-intermediate">
                                                <h4>Intermediate (B1-B2):</h4>
                                                <div className="word-tags">
                                                    {analysis.vocabulary_analysis.intermediate_words_used.map((word, idx) => (
                                                        <span key={idx} className="word-tag">{word}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                        {analysis.vocabulary_analysis.advanced_words_used && analysis.vocabulary_analysis.advanced_words_used.length > 0 && (
                                            <div className="vocab-category vocab-advanced">
                                                <h4>Advanced (C1-C2):</h4>
                                                <div className="word-tags">
                                                    {analysis.vocabulary_analysis.advanced_words_used.map((word, idx) => (
                                                        <span key={idx} className="word-tag">{word}</span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    {analysis.vocabulary_analysis.suggestions && (
                                        <p className="vocab-suggestions">{analysis.vocabulary_analysis.suggestions}</p>
                                    )}
                                </div>
                            )}

                            



                            {/* Teacher Response */}
                            {teacherResponse && (
                                <div className="result-section teacher-response-compact">
                                    <h3>Teacher Response</h3>
                                    <p className="response-text">
                                        {teacherResponse.text}
                                        <button 
                                            onClick={() => speakText(teacherResponse.text)}
                                            className="btn-speak-icon"
                                            title="Listen to response"
                                        >
                                            {isSpeaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
                                        </button>
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* History Tab */}
            {currentTab === 'history' && (
                <div className="history-content">
                    <h2>Practice History</h2>
                    {history.length === 0 ? (
                        <p className="empty-state">No practice sessions yet. Start practicing!</p>
                    ) : (
                        <div className="history-list">
                            {history.map((session) => (
                                <div key={session.id} className="history-item">
                                    <div className="history-header">
                                        <div className="history-header-left">
                                            <span className="history-date">
                                                {new Date(session.created_at).toLocaleString()}
                                            </span>
                                            <span className="history-mode">{session.practice_mode}</span>
                                        </div>
                                        <button 
                                            onClick={() => deleteHistorySession(session.id)}
                                            className="btn-delete-history"
                                            title="Delete recording"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                    {session.topic && <p className="history-topic">{session.topic}</p>}
                                    
                                    {/* Audio Playback */}
                                    {session.audio_url && (
                                        <div className="history-audio-player">
                                            <audio 
                                                id={`history-audio-${session.id}`}
                                                src={`${API_URL}${session.audio_url}`}
                                                onEnded={() => setPlayingAudioId(null)}
                                            />
                                            <button 
                                                onClick={() => toggleHistoryAudio(session.id, session.audio_url)}
                                                className="btn-play-audio"
                                                title={playingAudioId === session.id ? 'Pause' : 'Play recording'}
                                            >
                                                {playingAudioId === session.id ? <Pause size={16} /> : <Play size={16} />}
                                                <span>{playingAudioId === session.id ? 'Playing...' : 'Play Recording'}</span>
                                            </button>
                                        </div>
                                    )}
                                    
                                    <div className="history-scores">
                                        <span>Overall: {session.overall_score?.toFixed(1)}</span>
                                        <span>Pronunciation: {session.pronunciation_score?.toFixed(1)}</span>
                                        <span>Grammar: {session.grammar_score?.toFixed(1)}</span>
                                    </div>
                                    
                                    {/* Show transcription if available */}
                                    {session.transcription && (
                                        <div className="history-transcription">
                                            <p><strong>Your speech:</strong> {session.transcription}</p>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Topics Tab */}
            {currentTab === 'topics' && (
                <div className="topics-content">
                    <h2>Practice Topics</h2>
                    <div className="topics-grid">
                        {topics.map((topic) => (
                            <div 
                                key={topic.id} 
                                className={`topic-card ${selectedTopic?.id === topic.id ? 'selected' : ''}`}
                                onClick={() => handleTopicSelect(topic)}
                            >
                                <h3>{topic.title}</h3>
                                <p>{topic.description}</p>
                                <span className={`difficulty-badge ${topic.difficulty_level}`}>
                                    {topic.difficulty_level}
                                </span>
                                {topic.sample_questions && topic.sample_questions.length > 0 && (
                                    <div className="sample-questions">
                                        <p><strong>Sample questions:</strong></p>
                                        <ul>
                                            {topic.sample_questions.slice(0, 2).map((q, idx) => (
                                                <li key={idx}>{q}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SpeakingPractice;
