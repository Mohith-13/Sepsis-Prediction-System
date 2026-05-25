from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import joblib
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PARENT_DIR = os.path.abspath(os.path.join(BASE_DIR, '..'))
if PARENT_DIR not in sys.path:
    sys.path.append(PARENT_DIR)

from clinical_validation import validate_clinical_inputs

app = Flask(__name__)
CORS(app)

# Load models at the module level for performance

def load_resource(filename):
    # Try parent directory (local dev) and current directory (some cloud envs)
    paths = [
        os.path.join(BASE_DIR, '..', filename),
        os.path.join(BASE_DIR, filename),
        os.path.join(os.getcwd(), filename),
        filename
    ]
    for path in paths:
        if os.path.exists(path):
            print(f"Found {filename} at {path}")
            return joblib.load(path)
    raise FileNotFoundError(f"Could not find {filename} in any of {paths}")

# Pre-load models
rf_model = load_resource('sepsis_rf_model.pkl')
imputer = load_resource('sepsis_imputer.pkl')

@app.route('/api/predict', methods=['POST'])
def predict():
    try:
        data = request.get_json(silent=True)
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400

        validation_errors, validated_values = validate_clinical_inputs(data)
        if validation_errors:
            return jsonify({
                'success': False,
                'error': 'Validation failed',
                'errors': validation_errors
            }), 400
            
        # Parse gender back to numeric (Male: 0, Female: 1)
        gender_num = 0
        gender_val = str(data.get('gender', '')).lower()
        if gender_val == 'female' or gender_val == '1':
            gender_num = 1
            
        # Extract features (mapping 'map' to 'mean_arterial_pressure')
        input_dict = {
            'age': validated_values['age'],
            'gender': float(gender_num),
            'diabetes': float(1 if data.get('diabetes') else 0),
            'hypertension': float(1 if data.get('hypertension') else 0),
            'temperature': validated_values['temperature'],
            'heart_rate': validated_values['heart_rate'],
            'spo2': validated_values['spo2'],
            'mean_arterial_pressure': validated_values['map'],
            'wbc': validated_values['wbc'],
            'lactate': validated_values['lactate'],
        }
        
        # Convert to DataFrame
        df_input = pd.DataFrame([input_dict])
        
        # Impute missing values
        X_imputed = pd.DataFrame(imputer.transform(df_input), columns=df_input.columns)
        
        # Predict Probability
        probabilities = rf_model.predict_proba(X_imputed)[0]
        prob_sepsis = probabilities[1]
        
        # Determine Risk Level
        if prob_sepsis >= 0.60:
            risk_level = 'High'
        elif prob_sepsis >= 0.30:
            risk_level = 'Medium'
        else:
            risk_level = 'Low'
            
        return jsonify({
            'success': True,
            'risk_score': float(prob_sepsis),
            'risk_level': risk_level
        }), 200

    except Exception as e:
        print(f"Error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

# Entry point for Vercel
# Vercel Python runtime will look for an 'app' or 'handler' object
# if we use the Flask pattern.
if __name__ == '__main__':
    app.run(debug=True)
