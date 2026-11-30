# TravelGuard AI service

Configuration-only FastAPI service. It exposes health/configuration checks and interactive OpenAPI docs; claim analysis and ML behavior are not implemented yet.

## Run locally

Start Eureka Server first, then from this folder in PowerShell:

~~~powershell
Copy-Item .env.example .env
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
~~~

## Local checks

- Swagger UI: http://localhost:8000/docs
- OpenAPI JSON: http://localhost:8000/openapi.json
- Health: http://localhost:8000/health
- Configuration: http://localhost:8000/config-check
- Eureka dashboard: http://localhost:8761

The service registers in Eureka as TRAVELGUARD-AI. The gateway publishes it under /api/ai/:

- http://localhost:8020/api/ai/health
- http://localhost:8020/api/ai/config-check
- http://localhost:8020/api/ai/openapi.json

The Gateway Swagger UI includes a TravelGuard AI definition. For a second instance, set APP_PORT=8001 in its environment and launch Uvicorn on port 8001 as well.

