import { motion } from 'framer-motion';
import type { PredictionResult } from '../services/mlApi';
import { AlertTriangle, CheckCircle, Info } from 'lucide-react';

interface Props {
  result: PredictionResult;
}

const SepsisResultCard = ({ result }: Props) => {
  const isHighRisk = result.risk_level === 'High';
  
  let color = 'var(--color-green)';
  let bg = '#d1fae5';
  let Icon = CheckCircle;
  let message = 'Patient is presently stable. Continue routine monitoring.';

  if (result.risk_level === 'Medium') {
    color = 'var(--color-yellow)';
    bg = '#fef3c7';
    Icon = Info;
    message = 'Elevated markers detected. Increase monitoring frequency.';
  } else if (result.risk_level === 'High') {
    color = 'var(--color-red)';
    bg = '#fee2e2';
    Icon = AlertTriangle;
    message = 'High Risk of Sepsis! Immediate clinical attention required.';
  }

  const percentage = Math.round(result.risk_score * 100);

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className={`glass-panel ${isHighRisk ? 'alert-pulse' : ''}`}
      style={{ padding: '32px', textAlign: 'center', backgroundColor: bg, border: `2px solid ${color}` }}
    >
      <Icon size={48} color={color} style={{ margin: '0 auto 16px' }} />
      
      <h2 style={{ color, fontSize: '1.25rem', marginBottom: '8px' }}>
        {result.risk_level} Risk Detected
      </h2>
      
      <div style={{ position: 'relative', width: '120px', height: '120px', margin: '20px auto' }}>
        <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="50" cy="50" r="40" fill="transparent" stroke="#e2e8f0" strokeWidth="8" />
          <motion.circle 
            cx="50" cy="50" r="40" 
            fill="transparent" 
            stroke={color} 
            strokeWidth="8"
            strokeDasharray={251.2}
            initial={{ strokeDashoffset: 251.2 }}
            animate={{ strokeDashoffset: 251.2 - (251.2 * percentage) / 100 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '1.75rem', fontWeight: 700, color }}>{percentage}%</span>
        </div>
      </div>

      <p style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '1.1rem' }}>
        {message}
      </p>
    </motion.div>
  );
};

export default SepsisResultCard;
