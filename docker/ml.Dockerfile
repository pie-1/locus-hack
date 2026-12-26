FROM python:3.11-slim

WORKDIR /app

# Install system dependencies (ffmpeg is usually needed for audio processing)
RUN apt-get update && apt-get install -y \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the ml application
COPY . .

# Set environment variable to point to the correct app module
ENV PYTHONPATH=/app

EXPOSE 8001
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
