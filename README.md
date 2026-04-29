# NeuroScan AI - Brain Tumor MRI Classifier

A full-stack web application for CNN-based brain tumor classification from MRI images.

## Architecture

```
Brain Tumor MRI/
├── backend/                    # FastAPI Backend
│   ├── main.py                # API server with prediction endpoints
│   └── requirements.txt       # Python dependencies
├── frontend/                   # React (Vite) Frontend
│   ├── src/
│   │   ├── App.jsx            # Main application component
│   │   ├── index.css          # Design system & styles
│   │   └── main.jsx           # React entry point
│   ├── index.html             # HTML entry point
│   ├── vite.config.js         # Vite config with API proxy
│   └── package.json           # Node dependencies
├── brain_tumor_cnn.h5         # Pre-trained CNN model
├── Brain Tumor MRI Dataset/   # Dataset
│   └── Testing/               # Test images (1600 total)
│       ├── glioma/            # 400 images
│       ├── meningioma/        # 400 images
│       ├── notumor/           # 400 images
│       └── pituitary/         # 400 images
├── start-backend.bat          # Backend startup script
├── start-frontend.bat         # Frontend startup script
└── README.md                  # This file
```

## Features

- **Upload MRI Scans** — Drag & drop or click to upload brain MRI images
- **AI Classification** — CNN model classifies tumors into 4 categories:
  - Glioma (cancerous)
  - Meningioma (typically benign)
  - No Tumor (normal)
  - Pituitary (pituitary gland tumor)
- **Confidence Scores** — Visual probability bars for each class
- **Sample Browser** — Browse and classify images from the test dataset
- **Dataset Statistics** — Overview of the testing dataset
- **Dark Medical Theme** — Premium UI with glassmorphism effects

## Quick Start

### 1. Start the Backend (FastAPI)

```bash
# Option A: Use the batch script
start-backend.bat

# Option B: Manual
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

The API will be available at `http://localhost:8000`

### 2. Start the Frontend (React)

```bash
# Option A: Use the batch script
start-frontend.bat

# Option B: Manual
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:3000`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check & model status |
| POST | `/api/predict` | Upload image for classification |
| GET | `/api/sample-images` | Get sample images from test set |
| GET | `/api/sample-image/{cat}/{file}` | Serve a sample image |
| GET | `/api/predict-sample/{cat}/{file}` | Classify a sample image |
| GET | `/api/dataset-stats` | Dataset statistics |

## Model Details

- **Architecture**: CNN (Convolutional Neural Network)
- **Input Size**: 150×150 pixels, RGB
- **Preprocessing**: Rescale to [0, 1]
- **Classes**: Glioma, Meningioma, No Tumor, Pituitary
- **Accuracy**: ~99% on test set

## Tech Stack

- **Backend**: Python, FastAPI, TensorFlow/Keras, Pillow
- **Frontend**: React 18, Vite 5, Vanilla CSS
- **Model**: Pre-trained CNN (`.h5` format)
