import React, { useState, useEffect } from 'react';
import { useI18n } from '../i18n';

const Countdown = ({ dueDate }) => {
  const { t } = useI18n();
  const calculateTimeLeft = () => {
    const difference = +new Date(dueDate) - +new Date();
    let timeLeft = {};

    if (difference > 0) {
      timeLeft = {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    }

    return timeLeft;
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

  useEffect(() => {
    const timer = setTimeout(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearTimeout(timer);
  });

  const timerComponents = [];

  Object.keys(timeLeft).forEach((interval) => {
    if (!timeLeft[interval] && timerComponents.length === 0 && interval !== 'seconds' && interval !== 'minutes' ) {
      return;
    }
     if (timeLeft[interval] > 0){
        timerComponents.push(
      <span key={interval}>
        {timeLeft[interval]} {interval}{" "}
      </span>
    );
     }
  });

  return (
    <div>
      {timerComponents.length ? timerComponents : <span>{t('TimesUpTitle') || "Time's up!"}</span>}
    </div>
  );
};

export default Countdown;
