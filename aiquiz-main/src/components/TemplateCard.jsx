import React from 'react';

const TemplateCard = ({ template, onSelect }) => {
  return (
    <div 
      className="template-card"
      style={{ '--card-color': template.color }}
      onClick={onSelect}
    >
      <div className="template-icon">
        {template.icon}
      </div>
      <h3 className="template-name">{template.name}</h3>
      <p className="template-description">{template.description}</p>
      <div className="template-footer">
        <span className="template-link">
          Learn more <i className="bi bi-arrow-right"></i>
        </span>
      </div>
    </div>
  );
};

export default TemplateCard;
