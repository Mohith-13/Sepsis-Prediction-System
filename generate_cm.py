import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import confusion_matrix, ConfusionMatrixDisplay
import matplotlib.pyplot as plt
import joblib

print("Loading dataset...")
df = pd.read_csv('advanced_synthetic_icu_dataset.csv')

print("Loading model and imputer...")
rf_model = joblib.load('sepsis_rf_model.pkl')
imputer = joblib.load('sepsis_imputer.pkl')

target_col = 'sepsis_label'
features_to_keep = [
    'age', 'gender', 'diabetes', 'hypertension',
    'temperature', 'heart_rate', 'spo2', 'mean_arterial_pressure', 'wbc', 'lactate'
]

df['gender'] = df['gender'].map({'Male': 0, 'Female': 1, 'M': 0, 'F': 1}).fillna(0)

# Use patient-level split just like train_model.py
patients = df['patient_id'].unique()
train_patients, test_patients = train_test_split(patients, test_size=0.2, random_state=42)
df_test = df[df['patient_id'].isin(test_patients)].copy()

X_test = df_test[features_to_keep]
y_test = df_test[target_col]

# Preprocess X_test
X_test_imputed = pd.DataFrame(imputer.transform(X_test), columns=X_test.columns)

print("Calculating confusion matrix on unseen patients...")
y_pred = rf_model.predict(X_test_imputed)
cm = confusion_matrix(y_test, y_pred)

# Plotting
plt.figure(figsize=(10, 8))
disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=['No Sepsis', 'Sepsis'])
disp.plot(cmap='Blues', values_format='d')
plt.title('Confusion Matrix for Sepsis Prediction')
plt.savefig('confusion_matrix.png', dpi=300, bbox_inches='tight')
print("Confusion matrix saved as `confusion_matrix.png`")
