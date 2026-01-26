import React, { useState, useRef, useImperativeHandle, forwardRef } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import './PDFIngestion.css';

const PDFIngestion = forwardRef(({ onTopicsExtracted, onQuestionsGenerated }, ref) => {
  const { t } = useI18n();
  const [file, setFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ step: '', percent: 0 });
  const [extractedTopics, setExtractedTopics] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [extractedText, setExtractedText] = useState('');
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  // Expose file to parent component
  useImperativeHandle(ref, () => ({
    getFile: () => file
  }));

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const allowedTypes = [
        'application/pdf',
        'text/plain',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      
      if (!allowedTypes.includes(selectedFile.type)) {
        setError(t('InvalidFileType') || 'Invalid file type. Allowed: PDF, TXT, DOCX, XLSX');
        return;
      }
      if (selectedFile.size > 50 * 1024 * 1024) { // 50MB limit
        setError(t('FileTooLarge') || 'File size must be less than 50MB');
        return;
      }
      setFile(selectedFile);
      setError('');
      setExtractedTopics([]);
      setSelectedTopics([]);
      setExtractedText('');
    }
  };

  const processPDF = async () => {
    if (!file) return;

    setProcessing(true);
    setError('');

    try {
      // Step 1: Upload and process document
      setProgress({ step: t('ProcessingDocument') || 'Processing document...', percent: 30 });
      
      const formData = new FormData();
      formData.append('file', file);
      
      const processResult = await api.processDocument(formData);
      
      if (processResult.error) {
        throw new Error(processResult.error);
      }

      const text = processResult.text || '';
      setExtractedText(text);
      
      if (!text.trim()) {
        throw new Error(t('NoTextExtracted') || 'No text could be extracted from document');
      }

      // Step 2: Extract topics from text
      setProgress({ step: t('ExtractingTopics') || 'Extracting topics...', percent: 70 });
      const topicsResult = await api.extractTopicsFromText(text);
      
      if (topicsResult.error) {
        throw new Error(topicsResult.error);
      }

      const topics = topicsResult.topics || [];
      setExtractedTopics(topics);
      setSelectedTopics(topics.slice(0, 3)); // Pre-select first 3 topics
      
      if (onTopicsExtracted) {
        onTopicsExtracted(topics);
      }

      setProgress({ step: t('Ready') || 'Ready', percent: 100 });
    } catch (err) {
      console.error('PDF processing error:', err);
      setError(err.message || t('PDFProcessingFailed') || 'Failed to process document');
    } finally {
      setProcessing(false);
    }
  };

  const toggleTopic = (topic) => {
    setSelectedTopics(prev =>
      prev.includes(topic)
        ? prev.filter(t => t !== topic)
        : [...prev, topic]
    );
  };

  const generateQuestionsFromTopics = async () => {
    if (!selectedTopics.length) {
      setError(t('SelectAtLeastOneTopic') || 'Please select at least one topic');
      return;
    }

    setProcessing(true);
    setProgress({ step: t('GeneratingQuestions') || 'Generating questions...', percent: 50 });

    try {
      const result = await api.generateQuestionsFromTopics({
        topics: selectedTopics,
        sourceText: extractedText,
        questionCount: selectedTopics.length * 2 // 2 questions per topic
      });

      if (result.error) {
        throw new Error(result.error);
      }

      setProgress({ step: t('Complete') || 'Complete', percent: 100 });
      
      if (onQuestionsGenerated) {
        onQuestionsGenerated(result.questions || []);
      }
    } catch (err) {
      console.error('Question generation error:', err);
      setError(err.message || t('QuestionGenerationFailed') || 'Failed to generate questions');
    } finally {
      setProcessing(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setExtractedTopics([]);
    setSelectedTopics([]);
    setExtractedText('');
    setError('');
    setProgress({ step: '', percent: 0 });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="pdf-ingestion-panel">
      <div className="pdf-header">
        <h4>
          <i className="bi bi-file-earmark-text me-2"></i>
          {t('DocumentIngestion') || 'Document Ingestion'}
        </h4>
        <p className="pdf-subtitle">
          {t('PDFIngestionDesc') || 'Upload a PDF to automatically extract topics and generate questions'}
        </p>
      </div>

      {/* File Upload Zone */}
      <div 
        className={`pdf-dropzone ${file ? 'has-file' : ''}`}
        onClick={() => !file && fileInputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const droppedFile = e.dataTransfer.files?.[0];
          if (droppedFile) {
            handleFileSelect({ target: { files: [droppedFile] } });
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.doc,.docx,.xls,.xlsx"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        {file ? (
          <div className="pdf-file-info">
            <i className={`bi ${
              file.type.includes('pdf') ? 'bi-file-earmark-pdf-fill' :
              file.type.includes('word') || file.type.includes('document') ? 'bi-file-earmark-word-fill' :
              file.type.includes('sheet') || file.type.includes('excel') ? 'bi-file-earmark-excel-fill' :
              'bi-file-earmark-text-fill'
            }`}></i>
            <div className="file-details">
              <span className="file-name">{file.name}</span>
              <span className="file-size">{(file.size / 1024 / 1024).toFixed(2)} MB</span>
            </div>
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={clearFile}>
              <i className="bi bi-x-lg"></i>
            </button>
          </div>
        ) : (
          <div className="dropzone-content">
            <i className="bi bi-cloud-arrow-up"></i>
            <p>{t('DropDocumentHere') || 'Drop document here or click to browse'}</p>
            <span className="dropzone-hint">
              {t('SupportedFormats') || 'Supported: PDF, TXT, DOCX, XLSX'} • {t('MaxFileSize') || 'Max: 50MB'}
            </span>
          </div>
        )}
      </div>

      {/* Process Button */}
      {file && !extractedTopics.length && (
        <button
          type="button"
          className="btn btn-primary btn-process-pdf"
          onClick={processPDF}
          disabled={processing}
        >
          {processing ? (
            <>
              <span className="spinner-border spinner-border-sm me-2"></span>
              {progress.step}
            </>
          ) : (
            <>
              <i className="bi bi-cpu me-2"></i>
              {t('ProcessDocument') || 'Process Document'}
            </>
          )}
        </button>
      )}

      {/* Progress Bar */}
      {processing && (
        <div className="pdf-progress">
          <div className="progress">
            <div 
              className="progress-bar progress-bar-striped progress-bar-animated"
              style={{ width: `${progress.percent}%` }}
            ></div>
          </div>
          <span className="progress-text">{progress.step}</span>
        </div>
      )}

      {/* Extracted Topics */}
      {extractedTopics.length > 0 && (
        <div className="pdf-topics-section">
          <label className="topics-label">
            <i className="bi bi-bookmark-star me-1"></i>
            {t('ExtractedTopics') || 'Extracted Topics'} ({extractedTopics.length})
          </label>
          <div className="topics-grid">
            {extractedTopics.map((topic, idx) => (
              <button
                key={idx}
                type="button"
                className={`topic-chip ${selectedTopics.includes(topic) ? 'selected' : ''}`}
                onClick={() => toggleTopic(topic)}
              >
                {topic}
                {selectedTopics.includes(topic) && <i className="bi bi-check2 ms-1"></i>}
              </button>
            ))}
          </div>
          
          <button
            type="button"
            className="btn btn-success btn-generate"
            onClick={generateQuestionsFromTopics}
            disabled={processing || !selectedTopics.length}
          >
            {processing ? (
              <>
                <span className="spinner-border spinner-border-sm me-2"></span>
                {t('Generating') || 'Generating...'}
              </>
            ) : (
              <>
                <i className="bi bi-magic me-2"></i>
                {t('GenerateFromTopics') || 'Generate Questions from Selected Topics'}
              </>
            )}
          </button>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="alert alert-danger mt-3">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}
    </div>
  );
});

export default PDFIngestion;
