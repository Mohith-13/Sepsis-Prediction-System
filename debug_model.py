import joblib
import pandas as pd
import numpy as np

try:
    rf_model = joblib.load('sepsis_rf_model.pkl')
    imputer = joblib.load('sepsis_imputer.pkl')

    data = {
        'age': 20, 
        'gender': 0, 
        'diabetes': 0, 
        'hypertension': 0, 
        'temperature': 37.0, 
        'heart_rate': 60, 
        'spo2': 100, 
        'mean_arterial_pressure': 90, 
        'wbc': 5000, 
        'lactate': 0.5
    }

    df = pd.DataFrame([data])
    X_imp = pd.DataFrame(imputer.transform(df), columns=df.columns)
    prob = rf_model.predict_proba(X_imp)[0][1]
    print(f"Healthy Patient Sepsis Probability: {prob:.4f}")

    # Test Scenario 1 from Samplevalues.txt
    scenario1 = {
        'age': 25, 'gender': 0, 'diabetes': 0, 'hypertension': 0, 
        'temperature': 36.8, 'heart_rate': 70, 'spo2': 99, 
        'mean_arterial_pressure': 92, 'wbc': 6500, 'lactate': 0.8
    }
    df1 = pd.DataFrame([scenario1])
    X_imp1 = pd.DataFrame(imputer.transform(df1), columns=df1.columns)
    prob1 = rf_model.predict_proba(X_imp1)[0][1]
    print(f"Scenario 1 Sepsis Probability: {prob1:.4f}")

except Exception as e:
    print(f"Error: {e}")
