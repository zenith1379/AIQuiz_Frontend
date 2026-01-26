import React from 'react';

const SelectSetting = ({ label, id, value, onChange, options }) => {
  return (
    <div className="setting-item">
      <label htmlFor={id}>{label}</label>
      <div className="control">
        <select id={id} name={id} value={value} onChange={onChange}>
          {options.map(option => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default SelectSetting;
