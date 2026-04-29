"""
Brain Tumor MRI Classification - FastAPI Backend
Uses a pre-trained CNN model to classify brain MRI images into 4 categories:
- Glioma
- Meningioma
- No Tumor
- Pituitary
"""

import os
import io
import json
import random
import base64
from pathlib import Path
from typing import Optional

import numpy as np
from PIL import Image
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

# ──────────────────────────────────────────────
# Configuration
# ──────────────────────────────────────────────
MODEL_PATH = os.path.join(os.path.dirname(__file__), "..", "brain_tumor_cnn.h5")
DATASET_PATH = os.path.join(os.path.dirname(__file__), "..", "Brain Tumor MRI Dataset", "Testing")
IMAGE_SIZE = (150, 150)
CLASS_NAMES = ["Glioma", "Meningioma", "No Tumor", "Pituitary"]
CLASS_FOLDERS = ["glioma", "meningioma", "notumor", "pituitary"]

# Descriptions for each class
CLASS_DESCRIPTIONS = {
    "Glioma": "A cancerous brain tumor that originates in the glial cells. Gliomas are among the most common and aggressive types of brain tumors.",
    "Meningioma": "A typically non-cancerous (benign) tumor originating from the meninges — the membranes surrounding the brain and spinal cord.",
    "No Tumor": "The MRI scan appears normal with no detectable tumors. The brain tissue shows no abnormalities.",
    "Pituitary": "A tumor affecting the pituitary gland, which can be either cancerous or non-cancerous. The pituitary gland is a small gland at the base of the brain."
}

# Severity levels
CLASS_SEVERITY = {
    "Glioma": "High",
    "Meningioma": "Medium",
    "No Tumor": "None",
    "Pituitary": "Medium"
}

# ──────────────────────────────────────────────
# App Initialization
# ──────────────────────────────────────────────
app = FastAPI(
    title="Brain Tumor MRI Classifier",
    description="CNN-based Brain Tumor Classification API",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ──────────────────────────────────────────────
# Model Loading
# ──────────────────────────────────────────────
model = None

def load_model():
    """Load the pre-trained CNN model."""
    global model
    try:
        import tensorflow as tf
        model_path = os.path.abspath(MODEL_PATH)
        print(f"Loading model from: {model_path}")
        model = tf.keras.models.load_model(model_path)
        print("Model loaded successfully!")
        print(f"Model input shape: {model.input_shape}")
        print(f"Model output shape: {model.output_shape}")
    except Exception as e:
        print(f"Error loading model: {e}")
        model = None

@app.on_event("startup")
async def startup_event():
    """Load model on server startup."""
    load_model()

# ──────────────────────────────────────────────
# Helper Functions
# ──────────────────────────────────────────────
def preprocess_image(image_bytes: bytes) -> np.ndarray:
    """Preprocess an image for model prediction."""
    img = Image.open(io.BytesIO(image_bytes))
    img = img.convert("RGB")
    img = img.resize(IMAGE_SIZE)
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0)
    return img_array

def predict(image_bytes: bytes) -> dict:
    """Make a prediction on the given image."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    img_array = preprocess_image(image_bytes)
    predictions = model.predict(img_array, verbose=0)
    predicted_class_idx = np.argmax(predictions[0])
    confidence = float(predictions[0][predicted_class_idx])
    predicted_class = CLASS_NAMES[predicted_class_idx]
    
    # Build probabilities dict
    probabilities = {}
    for i, class_name in enumerate(CLASS_NAMES):
        probabilities[class_name] = float(predictions[0][i])
    
    return {
        "predicted_class": predicted_class,
        "confidence": confidence,
        "probabilities": probabilities,
        "description": CLASS_DESCRIPTIONS[predicted_class],
        "severity": CLASS_SEVERITY[predicted_class]
    }

def image_to_base64(image_path: str) -> str:
    """Convert image to base64 string."""
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")

# ──────────────────────────────────────────────
# API Endpoints
# ──────────────────────────────────────────────
@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "classes": CLASS_NAMES,
        "image_size": IMAGE_SIZE
    }

@app.post("/api/predict")
async def predict_endpoint(file: UploadFile = File(...)):
    """
    Predict brain tumor type from MRI image.
    
    Returns predicted class, confidence score, and probabilities for each class.
    """
    if model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded yet")
    
    # Validate file type
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")
    
    try:
        image_bytes = await file.read()
        result = predict(image_bytes)
        
        # Convert uploaded image to base64 for frontend display
        img = Image.open(io.BytesIO(image_bytes))
        img = img.convert("RGB")
        buffered = io.BytesIO()
        img.save(buffered, format="PNG")
        img_base64 = base64.b64encode(buffered.getvalue()).decode("utf-8")
        
        result["image"] = f"data:image/png;base64,{img_base64}"
        result["filename"] = file.filename
        
        return JSONResponse(content=result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.get("/api/sample-images")
async def get_sample_images(category: Optional[str] = None, count: int = 4):
    """Get sample images from the testing dataset."""
    dataset_path = os.path.abspath(DATASET_PATH)
    
    if not os.path.exists(dataset_path):
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    samples = []
    
    if category and category.lower() in [f.lower() for f in CLASS_FOLDERS]:
        # Get samples from specific category
        folder_idx = [f.lower() for f in CLASS_FOLDERS].index(category.lower())
        folder = CLASS_FOLDERS[folder_idx]
        folder_path = os.path.join(dataset_path, folder)
        
        if os.path.exists(folder_path):
            files = [f for f in os.listdir(folder_path) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
            selected = random.sample(files, min(count, len(files)))
            for f in selected:
                samples.append({
                    "filename": f,
                    "category": CLASS_NAMES[folder_idx],
                    "path": os.path.join(folder, f)
                })
    else:
        # Get samples from all categories
        for idx, folder in enumerate(CLASS_FOLDERS):
            folder_path = os.path.join(dataset_path, folder)
            if os.path.exists(folder_path):
                files = [f for f in os.listdir(folder_path) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
                selected = random.sample(files, min(max(1, count // 4), len(files)))
                for f in selected:
                    samples.append({
                        "filename": f,
                        "category": CLASS_NAMES[idx],
                        "path": os.path.join(folder, f)
                    })
    
    random.shuffle(samples)
    return {"samples": samples}

@app.get("/api/sample-image/{category}/{filename}")
async def get_sample_image(category: str, filename: str):
    """Serve a specific sample image from the testing dataset."""
    dataset_path = os.path.abspath(DATASET_PATH)
    file_path = os.path.join(dataset_path, category, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Image not found")
    
    return FileResponse(file_path, media_type="image/jpeg")

@app.get("/api/predict-sample/{category}/{filename}")
async def predict_sample(category: str, filename: str):
    """Predict on a sample image from the testing dataset."""
    if model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded yet")
    
    dataset_path = os.path.abspath(DATASET_PATH)
    file_path = os.path.join(dataset_path, category, filename)
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Image not found")
    
    try:
        with open(file_path, "rb") as f:
            image_bytes = f.read()
        
        result = predict(image_bytes)
        
        # Convert image to base64
        img = Image.open(io.BytesIO(image_bytes))
        img = img.convert("RGB")
        buffered = io.BytesIO()
        img.save(buffered, format="PNG")
        img_base64 = base64.b64encode(buffered.getvalue()).decode("utf-8")
        
        result["image"] = f"data:image/png;base64,{img_base64}"
        result["filename"] = filename
        result["actual_class"] = CLASS_NAMES[CLASS_FOLDERS.index(category)]
        result["is_correct"] = result["predicted_class"] == result["actual_class"]
        
        return JSONResponse(content=result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

@app.get("/api/dataset-stats")
async def get_dataset_stats():
    """Get statistics about the testing dataset."""
    dataset_path = os.path.abspath(DATASET_PATH)
    
    if not os.path.exists(dataset_path):
        raise HTTPException(status_code=404, detail="Dataset not found")
    
    stats = {}
    total = 0
    for idx, folder in enumerate(CLASS_FOLDERS):
        folder_path = os.path.join(dataset_path, folder)
        if os.path.exists(folder_path):
            count = len([f for f in os.listdir(folder_path) if f.lower().endswith(('.jpg', '.jpeg', '.png'))])
            stats[CLASS_NAMES[idx]] = count
            total += count
    
    return {
        "categories": stats,
        "total_images": total,
        "classes": CLASS_NAMES,
        "image_size": IMAGE_SIZE,
        "model_loaded": model is not None
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
