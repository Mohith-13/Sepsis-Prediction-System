export interface PatientData {
  age: number | '';
  gender: string;
  diabetes: boolean;
  hypertension: boolean;
  heart_rate: number | '';
  temperature: number | '';
  spo2: number | '';
  map: number | '';
  wbc: number | '';
  lactate: number | '';
}

export interface PredictionResult {
  risk_score: number;
  risk_level: 'Low' | 'Medium' | 'High';
}

export const predictSepsis = async (data: PatientData): Promise<PredictionResult> => {
  try {
    const API_URL = window.location.hostname === 'localhost' 
      ? 'http://localhost:5000/predict' 
      : (import.meta.env.VITE_API_URL || '/api/predict');

    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(result?.error || `API error: ${response.status}`);
    }
    
    if (result.success === false) {
      throw new Error(result.error || "Failed to calculate prediction");
    }

    return {
      risk_score: result.risk_score,
      risk_level: result.risk_level as "Low" | "Medium" | "High"
    };
  } catch (error) {
    console.error("Machine Learning API Error:", error);
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Unable to connect to the Machine Learning server. Please ensure the Python backend is running.");
  }
};
