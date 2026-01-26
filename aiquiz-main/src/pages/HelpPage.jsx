import React, { useState } from 'react';
import { useI18n } from '../i18n';
import './HelpPage.css';

const FAQItem = ({ faq, index, toggleFAQ }) => {
  return (
    <div
      className={`faq-item ${faq.open ? 'active' : ''}`}
      onClick={() => toggleFAQ(index)}
    >
      <div className="faq-question">
        {faq.question}
        <i className="bi bi-chevron-down"></i>
      </div>
      <div className="faq-answer">
        <p>{faq.answer}</p>
      </div>
    </div>
  );
};

const HelpPage = () => {
  const { t } = useI18n();

  const faqs = [
    {
      question: t('FAQ1Q') || 'How do I create a quiz?',
      answer: t('FAQ1A') || 'Navigate to the "Create Quiz" button in the navigation bar and choose your desired quiz type. You can then add questions, set options, and save your quiz.'
    },
    {
      question: t('FAQ2Q') || 'What is the AI Speaking Tutor?',
      answer: t('FAQ2A') || 'The AI Speaking Tutor is a feature that allows you to practice your speaking skills with an AI. It provides real-time feedback on pronunciation and fluency to help you improve.'
    },
    {
      question: t('FAQ3Q') || 'How can I upgrade my account?',
      answer: t('FAQ3A') || 'Click on the "Upgrade" button in the navigation bar to view our subscription plans. From there, you can choose a plan that suits your needs and proceed with the payment.'
    },
    {
      question: t('FAQ4Q') || 'My quiz is not saving. What should I do?',
      answer: t('FAQ4A') || 'First, check your internet connection. If the issue persists, try logging out and logging back in. If you continue to experience problems, please contact our support team using the form below.'
    }
  ];

  const [faqList, setFaqList] = useState(
    faqs.map(faq => ({ ...faq, open: false }))
  );

  const toggleFAQ = index => {
    setFaqList(
      faqList.map((faq, i) => {
        if (i === index) {
          faq.open = !faq.open;
        } else {
          faq.open = false;
        }
        return faq;
      })
    );
  };

  return (
    <div className="help-page">
      <div className="help-header">
        <h1>{t('HelpSupportTitle')}</h1>
        <p>{t('HelpSupportSubtitle')}</p>
      </div>

      <div className="help-section">
        <h2><i className="bi bi-question-circle-fill"></i> {t('FAQTitle')}</h2>
        <div className="faq-list">
          {faqList.map((faq, index) => (
            <FAQItem key={index} faq={faq} index={index} toggleFAQ={toggleFAQ} />
          ))}
        </div>
      </div>

      <div className="help-section">
        <h2><i className="bi bi-envelope-fill"></i> {t('ContactSupportTitle')}</h2>
        <div className="contact-info">
          <p>{t('ContactSupportLead')}</p>
          <p>Email: <a href="mailto:support@quizmaker.com">support@quizmaker.com</a></p>
        </div>
        <form className="contact-form">
          <div className="form-group">
            <label htmlFor="name">{t('ContactName')}:</label>
            <input type="text" id="name" name="name" required />
          </div>
          <div className="form-group">
            <label htmlFor="email">{t('ContactEmail')}:</label>
            <input type="email" id="email" name="email" required />
          </div>
          <div className="form-group">
            <label htmlFor="message">{t('ContactMessage')}:</label>
            <textarea id="message" name="message" rows="5" required></textarea>
          </div>
          <button type="submit" className="btn btn-primary">
            <i className="bi bi-send-fill"></i> {t('SendMessage')}
          </button>
        </form>
      </div>
    </div>
  );
};

export default HelpPage;
