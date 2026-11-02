FROM python:3.12-slim

# libgomp1: OpenMP runtime XGBoost needs on Linux (the macOS equivalent is brew's libomp)
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

ENV FORECAST_HOST=0.0.0.0 \
    FORECAST_PORT=5001 \
    PYTHONUNBUFFERED=1
EXPOSE 5001

RUN useradd --create-home forecast
USER forecast

CMD ["python", "-m", "app.main"]
