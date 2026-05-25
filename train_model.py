import pandas as pd
import numpy as np
from sklearn.model_selection import GroupKFold, train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import confusion_matrix, classification_report
import joblib

print("Loading dataset...")
df = pd.read_csv('advanced_synthetic_icu_dataset.csv')

# 2. Identify the target and feature columns
target_col = 'sepsis_label'
features_to_keep = [
    'age', 'gender', 'diabetes', 'hypertension',
    'temperature', 'heart_rate', 'spo2', 'mean_arterial_pressure', 'wbc', 'lactate'
]

# 3. Preprocessing
df['gender'] = df['gender'].map({'Male': 0, 'Female': 1, 'M': 0, 'F': 1}).fillna(0)

# We must split by patient_id to prevent data leakage!
# Otherwise the model just memorizes specific patients.
patients = df['patient_id'].unique()
train_patients, test_patients = train_test_split(patients, test_size=0.2, random_state=42)

df_train = df[df['patient_id'].isin(train_patients)].copy()
df_test = df[df['patient_id'].isin(test_patients)].copy()

X_train = df_train[features_to_keep]
y_train = df_train[target_col]
X_test = df_test[features_to_keep]
y_test = df_test[target_col]

print(f"Training on {len(train_patients)} patients, Testing on {len(test_patients)} patients")

# 4. Handle Missing Values
imputer = SimpleImputer(strategy='median')
X_train_imputed = pd.DataFrame(imputer.fit_transform(X_train), columns=X_train.columns)
X_test_imputed = pd.DataFrame(imputer.transform(X_test), columns=X_test.columns)

# 5. Train the Random Forest Model
# Using class_weight='balanced' helps with the 6% sepsis incidence
# Reduced max_depth to 8 to prevent overfitting to ICU noise
print("Training the Random Forest Classifier...")
rf_model = RandomForestClassifier(
    n_estimators=150, 
    max_depth=8, 
    min_samples_leaf=5,
    class_weight='balanced',
    random_state=42, 
    n_jobs=-1
)
rf_model.fit(X_train_imputed, y_train)

# 6. Evaluate the Model
y_pred = rf_model.predict(X_test_imputed)
accuracy = rf_model.score(X_test_imputed, y_test)
print("\nModel Evaluation (on UNSEEN patients):")
print(f"Accuracy: {accuracy * 100:.2f}%")
print("\nConfusion Matrix:")
print(confusion_matrix(y_test, y_pred))
print("\nClassification Report:")
print(classification_report(y_test, y_pred))

# 7. Save the Model and the Imputer
print("\nSaving model files to disk...")
joblib.dump(rf_model, 'sepsis_rf_model.pkl')
joblib.dump(imputer, 'sepsis_imputer.pkl')
print("Successfully saved `sepsis_rf_model.pkl` and `sepsis_imputer.pkl`!")
