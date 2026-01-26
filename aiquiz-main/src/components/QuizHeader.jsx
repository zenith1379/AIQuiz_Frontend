import React from 'react';

const QuizHeader = ({ quizTitle }) => {
  return (
    <header className="quiz-header">
      <div className="header-content">
        <div className="header-icon">
          <i className="bi bi-lightning-charge-fill"></i>
        </div>
        <div>
          <h1 className="header-title">QuizMaker Pro</h1>
          <p className="header-subtitle">Tạo các bài quiz tương tác một cách dễ dàng</p>
        </div>
      </div>
    </header>
  );
};

export default QuizHeader;
