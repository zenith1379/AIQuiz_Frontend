import React from 'react';

const ToggleSetting = ({ label, id, checked, onChange }) => {
  return (
    <div className="setting-item">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        <label className="toggle-switch">
          <input
            type="checkbox"
            id={id}
            name={id}
            checked={checked}
            onChange={onChange}
          />
          <span className="slider"></span>
        </label>
      </div>
    </div>
  );
};

export default ToggleSetting;
