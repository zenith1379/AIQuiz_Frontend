import React from 'react';
import { useI18n } from '../i18n';

const Footer = ({ className = '', lang, setLang }) => {
  const { t } = useI18n();
  
  return (
    <footer className={`footer ${className}`}>
      <div className="footer-container">
        <div className="footer-section">
          <h4>{t('SiteMap')}</h4>
          <ul>
            <li><a href="#about">About</a></li>
            <li><a href="#community">{t('Community')}</a></li>
            <li><a href="#contact">Contact</a></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#home">{t('Home')}</a></li>
            <li><a href="#language">{t('Language')}</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>{t('Account')}</h4>
          <ul>
            <li><a href="#logout">Log Out</a></li>
            <li><a href="#myschool">My School</a></li>
            <li><a href="#api">OEmbed API</a></li>
            <li><a href="#pricing">Price Plans</a></li>
            <li><a href="#privacy">Privacy Notice</a></li>
            <li><a href="#schoolplan">School Plan</a></li>
          </ul>
        </div>

        <div className="footer-section">
          <h4>{t('Language')}</h4>
          <div className="language-list">
            <button onClick={() => setLang('en')} className={lang === 'en' ? 'active' : ''}>
              <span className="flag">🇬🇧</span> English
            </button>
            <button onClick={() => setLang('vi')} className={lang === 'vi' ? 'active' : ''}>
              <span className="flag">🇻🇳</span> Tiếng Việt
            </button>
            <button onClick={() => setLang('ja')} className={lang === 'ja' ? 'active' : ''}>
              <span className="flag">🇯🇵</span> 日本語
            </button>
            <button onClick={() => setLang('zh')} className={lang === 'zh' ? 'active' : ''}>
              <span className="flag">🇨🇳</span> 中文
            </button>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>&copy; 2024 QuizMaker. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
