"""Local triage heuristic. Scores never authorize or deny a claim."""
import json
import logging
import math
from threading import Event, Thread
from uuid import uuid4

import pika
import assessments

from settings import RABBITMQ_HOST, RABBITMQ_PORT, RABBITMQ_USERNAME, RABBITMQ_PASSWORD

EXCHANGE = "travelguard.events"
QUEUE = "ai.claim-created"
log = logging.getLogger(__name__)


def score(event):
    amount = float(event["requestedAmount"])
    if event["type"] != "ClaimCreated" or not math.isfinite(amount) or amount <= 0:
        raise ValueError("Invalid claim")
    risk = round(min(amount / 10000, 1), 4)
    return {"eventId": str(uuid4()), "type": "ClaimScored", "claimId": event["claimId"],
            "riskScore": risk, "riskLevel": "HIGH" if risk >= .7 else "MEDIUM" if risk >= .3 else "LOW"}


def consume(stop):
    params = pika.ConnectionParameters(
        RABBITMQ_HOST, RABBITMQ_PORT, credentials=pika.PlainCredentials(
            RABBITMQ_USERNAME, RABBITMQ_PASSWORD), blocked_connection_timeout=10)
    while not stop.is_set():
        try:
            with pika.BlockingConnection(params) as connection:
                channel = connection.channel()
                channel.exchange_declare(EXCHANGE, "topic", durable=True)
                channel.queue_declare(QUEUE + ".dlq", durable=True)
                channel.queue_declare(QUEUE, durable=True, arguments={
                    "x-dead-letter-exchange": "", "x-dead-letter-routing-key": QUEUE + ".dlq"})
                channel.queue_bind(QUEUE, EXCHANGE, "claim.created")
                channel.confirm_delivery()
                channel.basic_qos(prefetch_count=1)
                for method, _, body in channel.consume(QUEUE, inactivity_timeout=1):
                    if stop.is_set():
                        return
                    if method is None:
                        continue
                    try:
                        result = score(json.loads(body))
                    except (ValueError, KeyError, TypeError, OverflowError):
                        log.exception("Invalid claim moved to DLQ")
                        channel.basic_reject(method.delivery_tag, requeue=False)
                        continue
                    assessments.save("claim", result)
                    channel.basic_publish(EXCHANGE, "claim.scored", json.dumps(result).encode(),
                                          pika.BasicProperties(content_type="application/json",
                                                               delivery_mode=2), mandatory=True)
                    channel.basic_ack(method.delivery_tag)
        except (pika.exceptions.AMQPError, assessments.sqlite3.Error):
            log.exception("Claim consumer disconnected")
            stop.wait(5)


def start_claim_consumer():
    stop = Event()
    worker = Thread(target=consume, args=(stop,), daemon=True)
    worker.start()
    return stop, worker
