from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import joblib
from clinical_validation import validate_clinical_inputs

app = Flask(__name__)
# Enable CORS so our React frontend on port 5173 can talk to this port 5000 API
CORS(app)

print("Loading Machine Learning models...")
rf_model = joblib.load('sepsis_rf_model.pkl')
imputer = joblib.load('sepsis_imputer.pkl')

@app.route('/predict', methods=['POST'])
def predict():
    try:
        # Get JSON data sent from React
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
        if str(data.get('gender', '')).lower() == 'female' or str(data.get('gender', '')) == '1':
            gender_num = 1
            
        # Extract validated features in the exact same order as training
        input_dict = {
            'age': validated_values['age'],
            'gender': float(gender_num),
            'diabetes': float(1 if data.get('diabetes') else 0),
            'hypertension': float(1 if data.get('hypertension') else 0),
            'temperature': validated_values['temperature'],
            'heart_rate': validated_values['heart_rate'],
            'spo2': validated_values['spo2'],
            'mean_arterial_pressure': validated_values['map'], # Notice 'map' translates to mean_arterial_pressure
            'wbc': validated_values['wbc'],
            'lactate': validated_values['lactate'],
        }
        
        # Convert dictionary to DataFrame for the imputer/model
        df_input = pd.DataFrame([input_dict])
        
        # Impute missing values just like during training
        X_imputed = pd.DataFrame(imputer.transform(df_input), columns=df_input.columns)
        
        # Predict Probability
        probabilities = rf_model.predict_proba(X_imputed)[0]
        
        # Assuming index 1 corresponds to "Sepsis Positive"
        prob_sepsis = probabilities[1]
        
        # Determine Risk Level based on thresholds
        if prob_sepsis >= 0.60:
            risk_level = 'High'
        elif prob_sepsis >= 0.30:
            risk_level = 'Medium'
        else:
            risk_level = 'Low'
            
        # Return exact JSON that React expects
        return jsonify({
            'success': True,
            'risk_score': float(prob_sepsis),
            'risk_level': risk_level
        }), 200

    except Exception as e:
        print(f"Error calculating prediction: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    print("Sepsis ML Backend API is running on http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
