import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import { CreditCard, Check, X, DollarSign, Award, Zap } from 'lucide-react';
import './PaymentPage.css';

const PaymentPage = () => {
  const { t } = useI18n();
  const userId = localStorage.getItem('userId');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [userSubscription, setUserSubscription] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);

  const plans = [
    {
      id: 'free',
      name: t('FreePlan') || 'Free',
      price: 0,
      period: t('Forever') || 'Forever',
      features: [
        { text: t('BasicQuizCreation') || '5 quizzes per month', included: true },
        { text: t('CommunityAccess') || 'Community access', included: true },
        { text: t('BasicSupport') || 'Basic support', included: true },
        { text: t('AIGeneration') || 'AI quiz generation', included: false },
        { text: t('SpeakingPractice') || 'Speaking practice', included: false },
        { text: t('AdvancedAnalytics') || 'Advanced analytics', included: false },
      ],
      popular: false,
      color: 'gray'
    },
    {
      id: 'premium_monthly',
      name: t('Premium') || 'Premium',
      price: 9.99,
      period: t('Monthly') || 'Monthly',
      paypalPlanId: 'P-PREMIUM-MONTHLY',
      features: [
        { text: t('UnlimitedQuizzes') || 'Unlimited quizzes', included: true },
        { text: t('AIGeneration') || 'AI quiz generation', included: true },
        { text: t('SpeakingPractice') || 'Speaking practice', included: true },
        { text: t('AdvancedAnalytics') || 'Advanced analytics', included: true },
        { text: t('PrioritySupport') || 'Priority support', included: true },
        { text: t('NoAds') || 'Ad-free experience', included: true },
      ],
      popular: true,
      color: 'blue'
    },
    {
      id: 'premium_yearly',
      name: t('PremiumYearly') || 'Premium Yearly',
      price: 99.99,
      period: t('Yearly') || 'Yearly',
      savings: t('Save20') || 'Save 20%',
      paypalPlanId: 'P-PREMIUM-YEARLY',
      features: [
        { text: t('AllPremiumFeatures') || 'All Premium features', included: true },
        { text: t('YearlySavings') || '2 months free', included: true },
        { text: t('ExclusiveContent') || 'Exclusive content', included: true },
        { text: t('EarlyAccess') || 'Early access to new features', included: true },
        { text: t('CustomBranding') || 'Custom branding', included: true },
        { text: t('DedicatedSupport') || 'Dedicated support', included: true },
      ],
      popular: false,
      color: 'gold'
    },
  ];

  useEffect(() => {
    loadUserSubscription();
  }, [userId]);

  useEffect(() => {
    // Load PayPal SDK
    if (!window.paypal) {
      const script = document.createElement('script');
      script.src = 'https://www.paypal.com/sdk/js?client-id=YOUR_PAYPAL_CLIENT_ID&vault=true&intent=subscription';
      script.async = true;
      script.onload = () => {
        console.log('PayPal SDK loaded');
      };
      document.body.appendChild(script);
    }
  }, []);

  const loadUserSubscription = async () => {
    if (!userId) return;
    try {
      const res = await fetch(`${api.API_URL}/api/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await res.json();
      setUserSubscription(data.subscription_type || 'free');
    } catch (err) {
      console.error('Failed to load subscription:', err);
    }
  };

  const handleSelectPlan = (plan) => {
    if (plan.id === 'free') {
      alert(t('AlreadyOnFreePlan') || 'You are on the free plan');
      return;
    }
    setSelectedPlan(plan);
    setError(null);
    setSuccess(null);
  };

  const initializePayPalButton = (planId) => {
    if (!window.paypal || !selectedPlan) return;

    const container = document.getElementById('paypal-button-container');
    if (!container) return;

    container.innerHTML = ''; // Clear previous buttons

    window.paypal.Buttons({
      style: {
        shape: 'rect',
        color: 'gold',
        layout: 'vertical',
        label: 'subscribe'
      },
      createSubscription: function(data, actions) {
        return actions.subscription.create({
          plan_id: selectedPlan.paypalPlanId
        });
      },
      onApprove: async function(data, actions) {
        console.log('Subscription approved:', data.subscriptionID);
        setLoading(true);
        try {
          const res = await fetch(`${api.API_URL}/api/payments/subscription/activate`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
              subscriptionId: data.subscriptionID,
              userId: userId,
              planId: selectedPlan.id
            })
          });

          if (!res.ok) throw new Error('Failed to activate subscription');

          setSuccess(t('SubscriptionSuccess') || 'Subscription activated successfully!');
          setSelectedPlan(null);
          loadUserSubscription();
        } catch (err) {
          console.error(err);
          setError(t('SubscriptionError') || 'Failed to activate subscription');
        } finally {
          setLoading(false);
        }
      },
      onError: function(err) {
        console.error('PayPal error:', err);
        setError(t('PaymentError') || 'Payment failed. Please try again.');
        setLoading(false);
      }
    }).render('#paypal-button-container');
  };

  useEffect(() => {
    if (selectedPlan && window.paypal) {
      setTimeout(() => initializePayPalButton(selectedPlan.id), 500);
    }
  }, [selectedPlan]);

  const handleCancelSubscription = async () => {
    if (!confirm(t('ConfirmCancel') || 'Are you sure you want to cancel your subscription?')) {
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${api.API_URL}/api/payments/subscription/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ userId })
      });

      if (!res.ok) throw new Error('Failed to cancel subscription');

      setSuccess(t('CancelSuccess') || 'Subscription cancelled successfully');
      loadUserSubscription();
    } catch (err) {
      console.error(err);
      setError(t('CancelError') || 'Failed to cancel subscription');
    } finally {
      setLoading(false);
    }
  };

  if (!userId) {
    return (
      <div className="payment-page">
        <div className="alert alert-warning">
          {t('PleaseLoginFirst') || 'Please login first'}
        </div>
      </div>
    );
  }

  return (
    <div className="payment-page">
      <header className="payment-header">
        <h1><CreditCard size={32} /> {t('Subscription') || 'Subscription & Payment'}</h1>
        <p>{t('ChoosePlan') || 'Choose the plan that works best for you'}</p>
      </header>

      {error && <div className="alert alert-danger">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="current-plan">
        <h3>{t('CurrentPlan') || 'Current Plan'}</h3>
        <div className="plan-badge">
          <Award size={20} />
          <span>{userSubscription === 'premium' ? t('Premium') : t('Free')}</span>
        </div>
        {userSubscription === 'premium' && (
          <button 
            className="btn btn-outline-danger btn-sm"
            onClick={handleCancelSubscription}
            disabled={loading}
          >
            {t('CancelSubscription') || 'Cancel Subscription'}
          </button>
        )}
      </div>

      <div className="plans-grid">
        {plans.map(plan => (
          <div 
            key={plan.id} 
            className={`plan-card ${plan.popular ? 'popular' : ''} ${selectedPlan?.id === plan.id ? 'selected' : ''}`}
          >
            {plan.popular && (
              <div className="popular-badge">
                <Zap size={16} /> {t('MostPopular') || 'Most Popular'}
              </div>
            )}
            {plan.savings && (
              <div className="savings-badge">
                {plan.savings}
              </div>
            )}

            <div className="plan-header">
              <h3>{plan.name}</h3>
              <div className="plan-price">
                <span className="currency">$</span>
                <span className="amount">{plan.price}</span>
                <span className="period">/ {plan.period}</span>
              </div>
            </div>

            <ul className="plan-features">
              {plan.features.map((feature, idx) => (
                <li key={idx} className={feature.included ? 'included' : 'excluded'}>
                  {feature.included ? <Check size={18} /> : <X size={18} />}
                  <span>{feature.text}</span>
                </li>
              ))}
            </ul>

            <button 
              className={`plan-button ${plan.id === userSubscription ? 'current' : ''}`}
              onClick={() => handleSelectPlan(plan)}
              disabled={loading || plan.id === userSubscription || plan.id === 'free'}
            >
              {plan.id === userSubscription ? t('CurrentPlan') : 
               plan.id === 'free' ? t('Free') : t('SelectPlan') || 'Select Plan'}
            </button>
          </div>
        ))}
      </div>

      {selectedPlan && (
        <div className="payment-modal">
          <div className="payment-modal-content">
            <button className="close-btn" onClick={() => setSelectedPlan(null)}>
              <X size={24} />
            </button>

            <h2>{t('CompletePayment') || 'Complete Payment'}</h2>
            <div className="selected-plan-info">
              <h3>{selectedPlan.name}</h3>
              <p className="plan-price-large">${selectedPlan.price} / {selectedPlan.period}</p>
            </div>

            <div id="paypal-button-container"></div>

            <p className="payment-note">
              {t('SecurePayment') || 'Secure payment processed by PayPal'}
            </p>
          </div>
        </div>
      )}

      <div className="payment-info">
        <h3>{t('PaymentInfo') || 'Payment Information'}</h3>
        <ul>
          <li>{t('SecureTransaction') || 'All transactions are secure and encrypted'}</li>
          <li>{t('CancelAnytime') || 'Cancel your subscription anytime'}</li>
          <li>{t('AutoRenewal') || 'Automatic renewal, can be disabled in settings'}</li>
          <li>{t('RefundPolicy') || '30-day money-back guarantee'}</li>
        </ul>
      </div>
    </div>
  );
};

export default PaymentPage;
