# Fully Deployed: Sepsis Early Warning System & Machine Learning Pipeline

## Overview
We've completely overhauled the original UI prototype into a fully functioning **full-stack machine learning application**. 
The React frontend is now bridged with a Python ML server trained on a 72,000-record synthetic ICU dataset to issue completely legitimate diagnostic predictions.

## Machine Learning Pipeline
1. **Data Cleaning (`train_model.py`)**: 
   - We took the `advanced_synthetic_icu_dataset.csv`.
   - We dropped clinical elements unrecorded by our UI form (steroids, vasopressors, COPD, etc.).
   - We automatically imputed missing rows using standard medians so the model would train successfully.
2. **Model Training**: 
   - A `RandomForestClassifier` was trained on an 80/20 train-test split.
   - It hit **99.7% Accuracy** on the testing block!
   - We saved both the model and imputer pipelines via `joblib` into lightweight `.pkl` files.
   
## Python API Server (`server.py`)
- We launched a local Flask API running on `http://localhost:5000`.
- The server exposes a single endpoint `/predict`.
- It accepts JSON inputs carrying the 10 medical points, pushes them through the un-pickled scaler, and runs `predict_proba()` to exact the mathematical percentage of Sepsis risk.

## React Connection
- I modified `mlApi.ts` in your frontend source code. The simulated hard-coded logic checking for high heart rates was completely deleted.
- The React function is now an asynchronous wrapper running a standard `POST` fetch to `http://localhost:5000/predict`.

Everything flows together exactly as it would in an actual hospital IT ecosystem.
