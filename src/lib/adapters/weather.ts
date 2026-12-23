import { WeatherForecastItem, ProviderResult } from '../types/providers';
import { findDestinationData } from '../data/curated-destinations';

export async function getWeatherForecast(
  city: string,
  startDate: string,
  daysCount: number
): Promise<ProviderResult<WeatherForecastItem[]>> {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  const isCredentialsConfigured = Boolean(apiKey);

  if (isCredentialsConfigured) {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&units=metric&appid=${apiKey}`
      );
      if (res.ok) {
        const json = await res.json();
        if (json.list && json.list.length > 0) {
          const forecasts: WeatherForecastItem[] = [];
          for (let i = 0; i < Math.min(daysCount, 7); i++) {
            const item = json.list[i * 8] || json.list[0];
            forecasts.push({
              date: item.dt_txt ? item.dt_txt.split(' ')[0] : startDate,
              tempCelsius: Math.round(item.main?.temp || 20),
              condition: item.weather?.[0]?.description || 'Clear Sky',
              icon: item.weather?.[0]?.icon || '01d',
              humidityPercent: item.main?.humidity || 55,
              windSpeedKmh: Math.round((item.wind?.speed || 3) * 3.6),
              rainChancePercent: item.pop ? Math.round(item.pop * 100) : 10,
            });
          }

          return {
            data: forecasts,
            source: 'LIVE',
            providerName: 'OpenWeatherMap API',
            isSimulated: false,
            message: 'Live atmospheric forecast retrieved via OpenWeatherMap API',
            timestamp: new Date().toISOString(),
            credentialsConfigured: true,
          };
        }
      }
    } catch (err) {
      console.warn('[Weather Adapter] Live OpenWeather API call failed:', err);
    }
  }

  // Fallback seasonal simulation based on curated climate data
  const dest = findDestinationData(city);
  const forecasts: WeatherForecastItem[] = [];
  const baseDate = new Date(startDate || Date.now());

  for (let i = 0; i < daysCount; i++) {
    const curDate = new Date(baseDate.getTime() + i * 86400000).toISOString().split('T')[0];
    const variance = ((i % 3) - 1) * 2;
    const isRainDay = i === 2;
    forecasts.push({
      date: curDate,
      tempCelsius: dest.climate.avgTempC + variance,
      condition: isRainDay ? 'Passing Showers' : 'Partly Cloudy & Pleasant',
      icon: isRainDay ? '10d' : '02d',
      humidityPercent: isRainDay ? 72 : 55,
      windSpeedKmh: 14 + (i % 4) * 2,
      rainChancePercent: isRainDay ? 60 : 15,
    });
  }

  return {
    data: forecasts,
    source: 'DEMO',
    providerName: 'Wayora Climate Forecast (Demo)',
    isSimulated: true,
    message: isCredentialsConfigured
      ? 'Live weather lookup timed out (showing seasonal averages)'
      : 'Demo weather active: Set OPENWEATHER_API_KEY in .env for real-time 7-day forecast',
    timestamp: new Date().toISOString(),
    credentialsConfigured: isCredentialsConfigured,
  };
}
