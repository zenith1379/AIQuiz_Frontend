import React, { useState } from 'react';
import { api } from '../services/api';
import './SubscriptionPage.css';

const SubscriptionPage = () => {
  const [isLoading, setIsLoading] = useState(null); // Can be 'paypal' or 'momo'
  const [error, setError] = useState('');

  const handlePayment = async (method) => {
    setError('');
    setIsLoading(method);
    try {
      const response = await api.createPaymentSession(method.toLowerCase());
      if (response && response.approval_url) {
        // Redirect the user to the payment provider's page
        window.location.href = response.approval_url;
      } else {
        throw new Error('Invalid response from server.');
      }
    } catch (err) {
      console.error(`Failed to create ${method} payment session:`, err);
      setError(`Could not initiate ${method} payment. Please try again later.`);
      setIsLoading(null);
    }
  };

  return (
    <div className="subscription-container">
      <div className="subscription-card">
        <h1 className="subscription-title">Upgrade Your Plan</h1>
        <p className="subscription-subtitle">
          Unlock premium features, including unlimited quiz creation, advanced AI tutoring, and detailed performance analytics.
        </p>

        {error && <div className="alert alert-danger mb-3">{error}</div>}

        <div className="plan-details">
          <h2 className="plan-name">Premium Plan</h2>
          <div className="plan-price">
            <span className="price-amount">$10</span>
            <span className="price-period">/ month</span>
          </div>
          <ul className="features-list">
            <li><i className="bi bi-check-circle-fill"></i> Unlimited Quizzes</li>
            <li><i className="bi bi-check-circle-fill"></i> AI Speaking Tutor Pro</li>
            <li><i className="bi bi-check-circle-fill"></i> Advanced Analytics</li>
            <li><i className="bi bi-check-circle-fill"></i> No Advertisements</li>
            <li><i className="bi bi-check-circle-fill"></i> Priority Support</li>
          </ul>
        </div>

        <div className="payment-options">
          <p className="payment-heading">Choose your payment method:</p>
          <div className="payment-buttons">
            <button
              className="btn-paypal"
              onClick={() => handlePayment('PayPal')}
              disabled={isLoading}
            >
              {isLoading === 'PayPal' ? (
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
              ) : (
                <><i className="bi bi-paypal"></i> Pay with PayPal</>
              )}
            </button>
            <button
              className="btn-momo"
              onClick={() => handlePayment('MoMo')}
              disabled={isLoading}
            >
              {isLoading === 'MoMo' ? (
                <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
              ) : (
                <><img src="https://upload.wikimedia.org/wikipedia/vi/f/fe/MoMo_Logo.png" alt="MoMo Logo" className="momo-logo" /> Pay with MoMo</>
              )}
            </button>
          </div>
        </div>
        
        <p className="footer-note">
          By upgrading, you agree to our Terms of Service and Privacy Policy. You can cancel your subscription at any time.
        </p>
      </div>
    </div>
  );
};

export default SubscriptionPage;
