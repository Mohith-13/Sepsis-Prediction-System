# Sepsis Early Warning System - Project Documentation

## Project Overview
The Sepsis Early Warning System is a production-grade web application designed to help healthcare professionals predict the risk of sepsis in patients based on clinical parameters. It combines a modern React frontend with a Python-based Machine Learning backend to provide real-time risk assessment and historical data tracking.

---

## Technical Architecture

### 1. High-Level Flow
1. **Data Entry**: The user enters patient clinical data (vitals and lab results) into the React dashboard.
2. **ML Prediction**: The frontend sends a POST request to the Python (Flask) API.
3. **Inference**: The Flask server loads a pre-trained **Random Forest Classifier** and calculates the sepsis risk score.
4. **Result Rendering**: The prediction is displayed on a dynamic dashboard with color-coded risk levels (Low, Medium, High).
5. **Data Persistence**: The result is automatically securely stored in **Google Firebase Firestore** for long-term tracking.

### 2. Frontend (The Interface)
- **Framework**: React 19 (built with Vite for ultimate performance).
- **Language**: TypeScript (Type-safe codebase).
- **Libraries used**:
    - `framer-motion`: Handles all card transitions and micro-animations.
    - `lucide-react`: Provides modern, medical-grade iconography.
    - `react-router-dom`: Manages navigation between Dashboard, History, and Login.
    - `firebase`: Official SDK for secure authentication and data storage.
- **Styling**: Vanilla CSS Design System with custom tokens for gradients, spacing, and glassmorphism effects.

### 3. Backend (The Prediction Engine)
- **Engine**: Python 3.14.
- **Framework**: Flask (Micro-framework for the web API).
- **Core Libraries**:
    - `scikit-learn`: Powering the Random Forest Machine Learning model.
    - `pandas`: Used for efficient data framing and preprocessing.
    - `joblib`: High-performance serialization for loading the `.pkl` model files.
    - `flask-cors`: Manages security between the React domain and the Flask API.
- **ML Model**: A Random Forest Classifier trained on synthetic ICU datasets, evaluating 10 key features (Age, HR, SpO2, Temp, MAP, WBC, Lactate, etc.).

### 4. Database & Auth (Storage)
- **Provider**: Google Firebase.
- **Firestore**: NoSQL database used to store prediction history.
- **Authentication**: Firebase Auth ensures that cada patient entry is linked to the specific healthcare provider logged in.

---

## Operational Guide

### Development Scripts
We use a unified script system to manage the stack:
- `npm run dev:all`: **[Recommended]** Starts both the Frontend and the ML Backend concurrently.
- `npm run backend`: Starts only the Python Flask server.
- `npm run dev`: Starts only the React Vite development server.

### Error Handling
The system includes robust connectivity checks. If the ML Backend is unreachable, the frontend will proactively alert the user to check the Python status rather than providing an inaccurate default prediction.

---

## File Structure
- `/src/pages/`: Contains main views (Dashboard, History, Login).
- `/src/services/`: Core logic for ML API (`mlApi.ts`) and Firebase (`firebase.ts`).
- `/src/components/`: Reusable UI elements (`Layout`, `SepsisResultCard`).
- `server.py`: The Python Flask API.
- `train_model.py`: Utility script for model training/retraining.
- `*.pkl`: Serialized Machine Learning models and imputers.
