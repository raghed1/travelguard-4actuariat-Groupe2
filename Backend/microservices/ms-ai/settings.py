"""Load the same Spring Cloud environment as the Java services at startup."""
import base64
import json
import os
import re
import socket
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from dotenv import dotenv_values

local = dotenv_values()
SERVICE_NAME = "travelguard-ai"
config_url = (os.getenv("CONFIG_SERVER_URL") or local.get("CONFIG_SERVER_URL")
              or "http://127.0.0.1:8888").rstrip("/")
profile = os.getenv("SPRING_PROFILES_ACTIVE", "default")


def config_request():
    password = os.getenv("CONFIG_SERVER_PASSWORD")
    if not password:
        file = Path.home() / ".travelguard" / "config.properties"
        if not file.is_file():
            raise RuntimeError("Start Config Server first or set CONFIG_SERVER_PASSWORD")
        password = dotenv_values(file).get("travelguard.config.password")
    if not password:
        raise RuntimeError("Missing Config Server credential")
    request = Request(f"{config_url}/{SERVICE_NAME}/{profile}")
    credentials = base64.b64encode(f"travelguard-config:{password}".encode()).decode()
    request.add_unredirected_header("Authorization", f"Basic {credentials}")
    return request


with urlopen(config_request(), timeout=8) as response:
    environment = json.load(response)

# Spring returns the most specific property source first.
properties = {}
for source in reversed(environment["propertySources"]):
    properties.update(source["source"])


def setting(key, variable):
    value = str(properties[key])
    placeholder = re.fullmatch(r"\$\{([^:]+):(.+)\}", value)
    if placeholder:
        value = os.getenv(placeholder[1], placeholder[2])
    return os.getenv(variable, value)


APP_PORT = int(setting("server.port", "APP_PORT"))
EUREKA_ENABLED = setting("ai.eureka.enabled", "EUREKA_ENABLED").lower() == "true"
registry = urlsplit(setting("eureka.client.service-url.defaultZone", "EUREKA_URL"))
EUREKA_SERVER = os.getenv("EUREKA_SERVER", f"{registry.scheme}://{registry.netloc}")
EUREKA_CONTEXT = os.getenv("EUREKA_CONTEXT", registry.path.rstrip("/"))
INSTANCE_HOST = setting("ai.instance.host", "EUREKA_INSTANCE_HOST")
INSTANCE_IP = (socket.gethostbyname(INSTANCE_HOST) if os.getenv("EUREKA_INSTANCE_IP") == "auto"
               else setting("ai.instance.ip", "EUREKA_INSTANCE_IP"))
BIND_HOST = os.getenv("BIND_HOST", INSTANCE_IP)
GATEWAY_BASE_URL = setting("ai.gateway.url", "GATEWAY_BASE_URL")
ISSUER = setting("spring.security.oauth2.resourceserver.jwt.issuer-uri", "KEYCLOAK_ISSUER")
JWKS_URL = os.getenv("KEYCLOAK_JWKS_URL", issuer + "/protocol/openid-connect/certs")
AUDIENCE = setting("spring.security.oauth2.resourceserver.jwt.audiences", "KEYCLOAK_AUDIENCE")
RABBITMQ_HOST = setting("spring.rabbitmq.host", "RABBITMQ_HOST")
RABBITMQ_PORT = int(setting("spring.rabbitmq.port", "RABBITMQ_PORT"))
RABBITMQ_USERNAME = setting("spring.rabbitmq.username", "RABBITMQ_USERNAME")
RABBITMQ_PASSWORD = os.getenv("RABBITMQ_PASSWORD") or local.get("RABBITMQ_PASSWORD") or "guest"
RABBITMQ_QUEUE = setting("ai.queue.contract", "RABBITMQ_QUEUE")
TRAVEL_QUEUE = setting("ai.queue.travel", "RABBITMQ_TRAVEL_QUEUE")
CONFIG_SOURCE = properties["info.config.source"]
