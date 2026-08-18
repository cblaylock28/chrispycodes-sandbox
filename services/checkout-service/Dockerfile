FROM python:3.11-slim

WORKDIR /app

# Install system build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python requirements
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

# Copy source and config
COPY newrelic.ini ./
COPY app/ ./app/

EXPOSE 8001

ENV PORT=8001
ENV ENVIRONMENT=production
ENV NEW_RELIC_CONFIG_FILE=newrelic.ini

# Run with New Relic Admin wrapper
CMD ["newrelic-admin", "run-program", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
