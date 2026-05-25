import { useState, type ChangeEvent, type FormEvent } from 'react';
import SepsisResultCard from '../components/SepsisResultCard';
import type { PatientData, PredictionResult } from '../services/mlApi';
import { predictSepsis } from '../services/mlApi';
import { db, auth } from '../services/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const initialData: PatientData = {
  age: '',
  gender: 'Male',
  diabetes: false,
  hypertension: false,
  heart_rate: '',
  temperature: '',
  spo2: '',
  map: '',
  wbc: '',
  lactate: ''
};

type ClinicalField = 'age' | 'heart_rate' | 'spo2' | 'map' | 'wbc' | 'lactate' | 'temperature';
type ValidationErrors = Partial<Record<ClinicalField, string>>;
type TouchedFields = Partial<Record<ClinicalField, boolean>>;

const rangedFields = [
  { name: 'age', label: 'Age', min: 1, max: 120 },
  { name: 'heart_rate', label: 'Heart Rate', min: 50, max: 150 },
  { name: 'spo2', label: 'SpO2', min: 70, max: 100 },
  { name: 'map', label: 'Mean Arterial Pressure (MAP)', min: 50, max: 250 },
  { name: 'wbc', label: 'WBC', min: 4000, max: 16000 },
  { name: 'lactate', label: 'Lactate', min: 0, max: 5 }
] as const;

const temperatureError = 'Temperature must be between 30°C and 45°C';

const toNumber = (value: number | '') => (typeof value === 'number' ? value : Number(value));

const isClinicalField = (field: keyof PatientData): field is ClinicalField => (
  rangedFields.some(({ name }) => name === field) || field === 'temperature'
);

const validatePatientData = (data: PatientData): ValidationErrors => {
  const errors: ValidationErrors = {};

  // Keep these frontend guardrails in sync with the backend validation before prediction.
  rangedFields.forEach(({ name, label, min, max }) => {
    const value = data[name];
    const numberValue = toNumber(value);

    if (value === '' || !Number.isFinite(numberValue) || numberValue < min || numberValue > max) {
      errors[name] = `${label} must be between ${min} and ${max}`;
    }
  });

  const temperature = toNumber(data.temperature);
  if (data.temperature === '' || !Number.isFinite(temperature) || temperature < 30 || temperature > 45) {
    errors.temperature = temperatureError;
  }

  return errors;
};

const buildPredictionPayload = (data: PatientData): PatientData => ({
  ...data,
  age: toNumber(data.age),
  temperature: toNumber(data.temperature),
  heart_rate: toNumber(data.heart_rate),
  spo2: toNumber(data.spo2),
  map: toNumber(data.map),
  wbc: toNumber(data.wbc),
  lactate: toNumber(data.lactate)
});

const Dashboard = () => {
  const [formData, setFormData] = useState<PatientData>(initialData);
  const [touched, setTouched] = useState<TouchedFields>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const validationErrors = validatePatientData(formData);
  const isFormValid = Object.keys(validationErrors).length === 0;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type, checked } = e.target as HTMLInputElement;
    const fieldName = name as keyof PatientData;

    setFormData(prev => ({
      ...prev,
      [fieldName]: type === 'checkbox' ? checked : (type === 'number' ? (value === '' ? '' : Number(value)) : value)
    }));

    if (isClinicalField(fieldName)) {
      setTouched(prev => ({ ...prev, [fieldName]: true }));
    }
  };

  const handleClear = () => {
    setFormData(initialData);
    setTouched({});
    setHasSubmitted(false);
    setResult(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!isFormValid) {
      alert('Please correct the highlighted clinical values before calculating risk.');
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const predictionPayload = buildPredictionPayload(formData);
      const pred = await predictSepsis(predictionPayload);
      setResult(pred);
      setIsLoading(false); // Stop the spinner immediately and show the card!

      const currentUser = auth.currentUser;
      if (!currentUser) {
        alert('Please log in before saving prediction history.');
        return;
      }

      // Store under the current user's profile so history stays account-specific.
      addDoc(collection(db, 'users', currentUser.uid, 'predictions'), {
        ...predictionPayload,
        risk_score: pred.risk_score,
        risk_level: pred.risk_level,
        userId: currentUser.uid,
        timestamp: serverTimestamp()
      }).catch(error => {
        console.error("Warning: Firebase write hung or failed (Database may not be initialized):", error);
      });
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error calculating risk");
      console.error(error);
      setIsLoading(false);
    }
  };

  const shouldShowError = (field: ClinicalField) => Boolean(validationErrors[field] && (touched[field] || hasSubmitted));

  const fieldClassName = (field: ClinicalField) => `input-field${shouldShowError(field) ? ' input-error' : ''}`;

  const renderFieldError = (field: ClinicalField) => (
    shouldShowError(field) ? <div className="field-error">{validationErrors[field]}</div> : null
  );

  return (
    <div>
      <h1 style={{ marginBottom: '24px', fontSize: '1.8rem', color: 'var(--color-blue)' }}>Patient Data Entry</h1>

      <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
        <div className="glass-panel" style={{ flex: '1 1 500px', padding: '32px' }}>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
              <div><label>Age (years)</label><input type="number" name="age" className={fieldClassName('age')} value={formData.age} onChange={handleChange} required min={1} max={120} />{renderFieldError('age')}</div>
              <div>
                <label>Gender</label>
                <select name="gender" className="input-field" value={formData.gender} onChange={handleChange} required>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div><label>Temperature (&deg;C)</label><input type="number" step="any" name="temperature" className={fieldClassName('temperature')} value={formData.temperature} onChange={handleChange} required min={30} max={45} />{renderFieldError('temperature')}</div>
              <div><label>Heart Rate (bpm)</label><input type="number" step="any" name="heart_rate" className={fieldClassName('heart_rate')} value={formData.heart_rate} onChange={handleChange} required min={50} max={150} />{renderFieldError('heart_rate')}</div>
              <div><label>SpO2 (%)</label><input type="number" step="any" name="spo2" className={fieldClassName('spo2')} value={formData.spo2} onChange={handleChange} required min={70} max={100} />{renderFieldError('spo2')}</div>
              <div><label>Mean Arterial Press. (mmHg)</label><input type="number" step="any" name="map" className={fieldClassName('map')} value={formData.map} onChange={handleChange} required min={50} max={250} />{renderFieldError('map')}</div>
              <div><label>WBC Count (cells/mcL)</label><input type="number" step="any" name="wbc" className={fieldClassName('wbc')} value={formData.wbc} onChange={handleChange} required min={4000} max={16000} />{renderFieldError('wbc')}</div>
              <div><label>Lactate (mmol/L)</label><input type="number" step="any" name="lactate" className={fieldClassName('lactate')} value={formData.lactate} onChange={handleChange} required min={0} max={5} />{renderFieldError('lactate')}</div>
            </div>

            <div style={{ display: 'flex', gap: '24px', marginBottom: '32px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" name="diabetes" checked={formData.diabetes} onChange={handleChange} />
                Diabetes
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" name="hypertension" checked={formData.hypertension} onChange={handleChange} />
                Hypertension
              </label>
            </div>

            <div style={{ display: 'flex', gap: '16px' }}>
              <button type="button" className="btn btn-secondary" onClick={handleClear} style={{ flex: 1 }}>Clear</button>
              <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={isLoading || !isFormValid}>
                {isLoading ? 'Analyzing...' : 'Calculate Risk'}
              </button>
            </div>
          </form>
        </div>

        <div style={{ flex: '1 1 400px' }}>
          {isLoading && (
            <div className="glass-panel" style={{ padding: '40px', textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ animation: 'spin 1s linear infinite', width: '40px', height: '40px', border: '4px solid #e2e8f0', borderTop: '4px solid var(--color-blue)', borderRadius: '50%', margin: '0 auto 16px' }}></div>
              <p>Analyzing parameters with ML model...</p>
              <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            </div>
          )}
          {result && !isLoading && (
            <SepsisResultCard result={result} />
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
