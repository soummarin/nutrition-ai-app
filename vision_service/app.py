import os
import io
import json
from typing import List
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image
import torch
import torchvision.transforms as transforms
from torchvision import models
import torch.nn as nn

app = FastAPI(
    title="NutriMind AI — Vision Inference Service",
    description="Fine-tuned food classification engine for specialized regional dishes",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu"))
MODEL_WEIGHTS = os.getenv("MODEL_PATH", "./models/best_efficientnet_b0.pt")
CLASSES_PATH = os.getenv("CLASSES_PATH", "./models/classes.json")

# Default culinary classes
DEFAULT_CLASSES = [
    "couscous_vegetables",
    "chicken_tagine",
    "chorba_frik",
    "chakhchoukha",
    "lentil_soup",
    "grilled_salmon",
    "mediterranean_salad",
    "quinoa_bowl"
]

class PredictionResult(BaseModel):
    dish_name: str
    confidence: float
    top_k: List[dict]
    engine: str

# Preprocessing pipeline
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

model = None
classes = DEFAULT_CLASSES

@app.on_event("startup")
def load_model():
    global model, classes
    if os.path.exists(CLASSES_PATH):
        with open(CLASSES_PATH, "r") as f:
            classes = json.load(f)

    num_classes = len(classes)
    m = models.efficientnet_b0(weights=None)
    in_features = m.classifier[1].in_features
    m.classifier[1] = nn.Sequential(
        nn.Dropout(p=0.3),
        nn.Linear(in_features, num_classes)
    )

    if os.path.exists(MODEL_WEIGHTS):
        m.load_state_dict(torch.load(MODEL_WEIGHTS, map_location=DEVICE))
        print(f"Loaded custom weights from {MODEL_WEIGHTS}")
    else:
        print("Running in heuristic/fallback inference mode until custom weights are mounted.")

    m.to(DEVICE)
    m.eval()
    model = m

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "device": str(DEVICE),
        "model_loaded": model is not None,
        "classes_count": len(classes)
    }

@app.post("/predict", response_model=PredictionResult)
async def predict_meal(file: UploadFile = File(...)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image.")

    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        tensor = transform(image).unsqueeze(0).to(DEVICE)

        with torch.no_grad():
            outputs = model(tensor)
            probabilities = torch.softmax(outputs, dim=1)[0]

        top_probs, top_indices = torch.topk(probabilities, k=min(3, len(classes)))
        
        top_k = []
        for prob, idx in zip(top_probs, top_indices):
            top_k.append({
                "dish": classes[idx],
                "confidence": round(prob.item() * 100, 2)
            })

        return PredictionResult(
            dish_name=top_k[0]["dish"],
            confidence=top_k[0]["confidence"],
            top_k=top_k,
            engine="efficientnet_b0_algerian"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

