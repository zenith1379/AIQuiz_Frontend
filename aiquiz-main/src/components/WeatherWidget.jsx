import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import './WeatherWidget.css';

const WeatherWidget = () => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  const getIconType = (conditionRaw) => {
    const c = String(conditionRaw || '').toLowerCase();
    if (c.includes('storm') || c.includes('thunder')) return 'storm';
    if (c.includes('snow') || c.includes('sleet')) return 'snow';
    if (c.includes('rain') || c.includes('drizzle')) return 'rain';
    if (c.includes('cloud') || c.includes('overcast')) return 'cloud';
    if (c.includes('fog') || c.includes('mist') || c.includes('haze')) return 'fog';
    if (c.includes('clear') || c.includes('sun')) return 'sun';
    return 'partly';
  };

  const WeatherIcon = ({ type }) => {
    const common = {
      width: 26,
      height: 26,
      viewBox: '0 0 24 24',
      fill: 'none',
      xmlns: 'http://www.w3.org/2000/svg',
    };

    const stroke = 'currentColor';

    if (type === 'sun') {
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" stroke={stroke} strokeWidth="2" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }

    if (type === 'cloud') {
      return (
        <svg {...common}>
          <path d="M7 18h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.7A3.5 3.5 0 0 0 7 18Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    }

    if (type === 'rain') {
      return (
        <svg {...common}>
          <path d="M7 16h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.7A3.5 3.5 0 0 0 7 16Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 20l-1 2M12 20l-1 2M15 20l-1 2" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }

    if (type === 'snow') {
      return (
        <svg {...common}>
          <path d="M7 16h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.7A3.5 3.5 0 0 0 7 16Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 20h0M12 20h0M15 20h0" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    }

    if (type === 'storm') {
      return (
        <svg {...common}>
          <path d="M7 16h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.6 1.7A3.5 3.5 0 0 0 7 16Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 17l-2 4h3l-2 3" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }

    if (type === 'fog') {
      return (
        <svg {...common}>
          <path d="M5 10h14M3 14h18M6 18h12" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }

    // partly
    return (
      <svg {...common}>
        <path d="M9 18h8a4 4 0 0 0 0-8 5 5 0 0 0-9.6 1.7A3.2 3.2 0 0 0 9 18Z" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <path d="M7 10a4 4 0 0 1 4-4" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  };

  useEffect(() => {
    const fetchWeatherForCoords = async (lat, lon) => {
      try {
        setLoading(true);
        // Backend của bạn cần lat, lon. Giả sử api.getWeather có thể xử lý object này.
        const data = await api.getWeather({ lat, lon });
        setWeather(data);
        setError(null);
      } catch (err) {
        setError('Could not fetch weather.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    // Hàm dự phòng khi không lấy được vị trí
    const fetchWeatherForCity = async (city) => {
      try {
        setLoading(true);
        const data = await api.getWeather(city);
        setWeather(data);
        setError(null);
      } catch (err) {
        setError('Could not fetch weather.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => fetchWeatherForCoords(position.coords.latitude, position.coords.longitude),
        () => fetchWeatherForCity('Ho Chi Minh City') // Lỗi hoặc từ chối -> dùng mặc định
      );
    } else {
      fetchWeatherForCity('Ho Chi Minh City'); // Trình duyệt cũ -> dùng mặc định
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date) => {
    return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return <div className="weather-widget">Loading weather...</div>;
  }

  if (error) {
    return <div className="weather-widget error">{error}</div>;
  }

  return (
    <div className="weather-widget">
      <span className="time-display">
        <i className="bi bi-clock"></i>
        {formatTime(currentTime)}
      </span>
      {weather && (
        <>
          <span className="divider">|</span>
          <span className="city">{weather.location || weather.city}</span>
          <span className="weather-icon" aria-label={weather.condition || 'Weather'} title={`${weather.condition || 'Weather'} - ${Math.round(weather.temperature_celsius)}°C`}>
            <WeatherIcon type={getIconType(weather.condition)} />
          </span>
          <span className="temp">{Math.round(weather.temperature_celsius)}°C</span>
        </>
      )}
    </div>
  );
};

export default WeatherWidget;
