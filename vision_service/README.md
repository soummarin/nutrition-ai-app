# NutriMind AI — Vision Model Service (Phase 4)

This module provides an optional secondary vision inference engine specializing in local/regional cuisine (such as Algerian dishes) where generalist cloud vision models often lack granular cultural training data.

---

## 1. Directory Structure

```
vision_service/
├── app.py                      # FastAPI microservice with /predict endpoint
├── train.py                    # PyTorch fine-tuning script (EfficientNet-B0)
├── requirements-docker.txt     # Python dependencies for Docker container
├── Dockerfile                  # Container specification
└── README.md
```

---

## 2. Dataset Requirements

To fine-tune the model, provide your labeled dataset under `data/algerian_dishes/` organized in standard ImageFolder structure (one folder per class):

```
data/algerian_dishes/
├── couscous/
│   ├── image_001.jpg
│   └── ...
├── tagine_zitoun/
├── chorba_frik/
├── chakhchoukha/
└── rechta/
```

Recommended minimum: **50–100 images per class** with clear top-down or 45-degree angle lighting.

---

## 3. Training the Model

Run the training pipeline with reproducible seeds (70/15/15 train/val/test split):

```bash
python train.py --data_dir ./data/algerian_dishes --epochs 20 --batch_size 32
```

The script automatically generates:
- `models/best_efficientnet_b0.pt`: Checkpoint with highest validation accuracy.
- `models/metrics.json`: Per-class precision, recall, and macro-F1.
- `models/confusion_matrix.png`: Visual confusion matrix plot.

---

## 4. Serving with FastAPI

### Run locally:
```bash
uvicorn app:app --host 0.0.0.0 --port 8000
```

### Run with Docker:
```bash
docker build -t nutrimind-vision-service .
docker run -p 8000:8000 nutrimind-vision-service
```

### Test prediction endpoint:
```bash
curl -X POST "http://localhost:8000/predict" -F "file=@sample_meal.jpg"
```

Response format:
```json
{
  "dish_name": "couscous_vegetables",
  "confidence": 94.2,
  "top_k": [
    { "dish": "couscous_vegetables", "confidence": 94.2 },
    { "dish": "chicken_tagine", "confidence": 4.1 },
    { "dish": "chorba_frik", "confidence": 1.7 }
  ],
  "engine": "efficientnet_b0_algerian"
}
```

