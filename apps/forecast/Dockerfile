FROM python:3.12-slim

# libgomp1: OpenMP runtime XGBoost needs on Linux (the macOS equivalent is brew's libomp)
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

# Port: FORECAST_PORT, else the host's PORT (Render), else 5001.
ENV FORECAST_HOST=0.0.0.0 \
    PYTHONUNBUFFERED=1
EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:%s/health' % (os.environ.get('FORECAST_PORT') or os.environ.get('PORT') or '5001'), timeout=3)" || exit 1

RUN useradd --create-home forecast
USER forecast

CMD ["python", "-m", "app.main"]
