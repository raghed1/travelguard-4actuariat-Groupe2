import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI

from py_eureka_client.eureka_client import EurekaClient

from consumer import start_consumer, stop_consumer
from travel_consumer import start_travel_consumer, stop_travel_consumer
load_dotenv()

SERVICE_NAME = os.getenv("APP_NAME", "travelguard-ai")
APP_PORT = int(os.getenv("APP_PORT", "8000"))

EUREKA_ENABLED = os.getenv(
    "EUREKA_ENABLED", "true"
).lower() == "true"

EUREKA_SERVER = os.getenv(
    "EUREKA_SERVER", "http://localhost:8761"
)

EUREKA_CONTEXT = os.getenv(
    "EUREKA_CONTEXT", "/eureka"
)

INSTANCE_HOST = os.getenv(
    "EUREKA_INSTANCE_HOST", "localhost"
)

INSTANCE_IP = os.getenv(
    "EUREKA_INSTANCE_IP", "127.0.0.1"
)

GATEWAY_BASE_URL = os.getenv(
    "GATEWAY_BASE_URL",
    "http://localhost:8020/api/ai"
)


@asynccontextmanager
async def lifespan(app: FastAPI):

    client = None

    # Démarrage du Consumer RabbitMQ
    start_consumer()
    start_travel_consumer()

    # Enregistrement Eureka
    if EUREKA_ENABLED:

        client = EurekaClient(
            eureka_server=EUREKA_SERVER,
            eureka_context=EUREKA_CONTEXT,
            app_name=SERVICE_NAME,
            instance_host=INSTANCE_HOST,
            instance_ip=INSTANCE_IP,
            instance_port=APP_PORT,
            home_page_url=f"http://{INSTANCE_HOST}:{APP_PORT}/",
            status_page_url=f"http://{INSTANCE_HOST}:{APP_PORT}/config-check",
            health_check_url=f"http://{INSTANCE_HOST}:{APP_PORT}/health",
        )

        await client.start()

        app.state.eureka_client = client

    try:
        yield

    finally:

        # Arrêt du Consumer RabbitMQ
        stop_consumer()
        stop_travel_consumer()

        # Arrêt du client Eureka
        if client is not None:
            await client.stop()


app = FastAPI(
    title="TravelGuard AI",
    version="0.1.0",
    description="Configuration and health endpoints for the TravelGuard AI service.",
    servers=[
        {
            "url": GATEWAY_BASE_URL,
            "description": "API Gateway"
        },
        {
            "url": f"http://localhost:{APP_PORT}",
            "description": f"Direct FastAPI instance on port {APP_PORT}"
        },
    ],
    lifespan=lifespan,
)


@app.get("/", tags=["service"])
async def service_root():

    return {
        "service": SERVICE_NAME,
        "status": "UP",
        "docs": "/docs",
        "openapi": "/openapi.json",
    }


@app.get("/health", tags=["service"])
async def health():

    return {
        "service": SERVICE_NAME,
        "status": "UP"
    }


@app.get("/config-check", tags=["configuration"])
async def config_check():

    return {
        "service": SERVICE_NAME,
        "status": "UP",
        "port": APP_PORT,
        "eurekaEnabled": EUREKA_ENABLED,
    }