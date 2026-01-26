import React from 'react';

const ButtonSetting = ({ label, buttons }) => {
  return (
    <div className="setting-item">
      <label>{label}</label>
      <div className="control">
        {buttons.map((button, index) => (
          <button
            key={index}
            className={`btn ${button.className}`}
            onClick={button.onClick}
            style={{ marginLeft: index > 0 ? '10px' : '0' }}
          >
            {button.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ButtonSetting;
