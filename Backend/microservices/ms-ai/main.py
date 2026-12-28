from contextlib import asynccontextmanager

from settings import (APP_PORT, BIND_HOST, SERVICE_NAME, EUREKA_ENABLED, EUREKA_CONTEXT,
                      EUREKA_SERVER, INSTANCE_HOST, INSTANCE_IP, GATEWAY_BASE_URL, CONFIG_SOURCE)
from fastapi import FastAPI, Depends
from claim_consumer import start_claim_consumer
from security import authenticate, staff
import assessments

from py_eureka_client.eureka_client import EurekaClient

from consumer import start_consumer, stop_consumer
from travel_consumer import start_travel_consumer, stop_travel_consumer
@asynccontextmanager
async def lifespan(app: FastAPI):

    assessments.initialize()
    client = None

    # Démarrage du Consumer RabbitMQ
    stop_claims, claims_worker = start_claim_consumer()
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
            status_page_url=f"http://{INSTANCE_HOST}:{APP_PORT}/health",
            health_check_url=f"http://{INSTANCE_HOST}:{APP_PORT}/health",
        )

        await client.start()

        app.state.eureka_client = client

    try:
        yield

    finally:

        # Arrêt du Consumer RabbitMQ
        stop_claims.set()
        claims_worker.join(timeout=3)
        stop_consumer()
        stop_travel_consumer()

        # Arrêt du client Eureka
        if client is not None:
            await client.stop()


app = FastAPI(
    title="TravelGuard AI",
    version="0.1.0",
    description="Rule-based risk assessments and health endpoints.",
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


@app.get("/assessments", dependencies=[Depends(staff)], tags=["risk"])
def list_assessments():
    return assessments.recent()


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


@app.get("/config-check", dependencies=[Depends(authenticate)], tags=["configuration"])
async def config_check():

    return {
        "service": SERVICE_NAME,
        "status": "UP",
        "port": APP_PORT,
        "configSource": CONFIG_SOURCE,
        "eurekaEnabled": EUREKA_ENABLED,
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=BIND_HOST, port=APP_PORT)
