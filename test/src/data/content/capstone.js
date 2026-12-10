export const CAPSTONE_DOCKERFILE = `FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY app.py model.json ./
USER 10001
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
`;
export const CAPSTONE_REQUIREMENTS = "fastapi==0.116.1\nuvicorn==0.35.0\nhttpx==0.28.1\n";

export const CAPSTONE_STARTER = `"""Drying time service, a Tensoria capstone.

Install: python -m pip install fastapi uvicorn httpx
Run the local checks: python app.py
After implementing the service: uvicorn app:app --host 127.0.0.1 --port 8000
Build from the directory with app.py, model.json, requirements.txt, and Dockerfile:
    docker build -t drying:v1 .
    docker run --rm -p 127.0.0.1:8000:8000 drying:v1
The train and test splits below are synthetic and ordered by collection time.
"""
import json
import math
from pathlib import Path
from statistics import mean

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

TRAIN = [(1, 3), (2, 5), (3, 7), (4, 9)]
TEST = [(7, 15), (8, 18)]
MODEL_PATH = Path(__file__).with_name("model.json") if "__file__" in globals() else Path("model.json")

class Observation(BaseModel):
    thickness: float = Field(gt=0, le=10, allow_inf_nan=False)

def train(rows):
    # TODO: compute a least-squares line from TRAIN and return {"w", "b", "version"}.
    # b = mean_y - w * mean_x, w = sum((x - mean_x)*(y - mean_y)) / sum((x - mean_x)**2)
    raise NotImplementedError("train")

def load_model(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    if data["version"] != "dry-v1" or not all(math.isfinite(data[key]) for key in ("w", "b")):
        raise ValueError("Unsupported model artifact")
    return data

def build_app(model):
    app = FastAPI(title="Drying time")
    # TODO: add GET /ready and POST /predict with Observation.
    # /ready → {"ready": True, "model": model["version"]}
    # /predict → {"minutes": prediction, "model": model["version"]}
    return app

def evaluate(client):
    # TODO: use the API to predict all TEST rows, calculate MAE, and compare with the train mean.
    raise NotImplementedError("evaluate")

if __name__ == "__main__":
    MODEL_PATH.write_text(json.dumps(train(TRAIN), allow_nan=False), encoding="utf-8")
    loaded = load_model(MODEL_PATH)
    with TestClient(build_app(loaded)) as client:
        assert client.get("/ready").json() == {"ready": True, "model": "dry-v1"}
        invalid = client.post("/predict", json={"thickness": 0})
        assert invalid.status_code == 422
        mae, baseline_mae = evaluate(client)
        assert math.isclose(mae, 0.5) and math.isclose(baseline_mae, 10.5)
        assert mae < baseline_mae
    print("CAPSTONE OK")
else:
    app = build_app(load_model(MODEL_PATH))
`;
