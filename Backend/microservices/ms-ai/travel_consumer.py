
import json
import os
import threading

import pika
from dotenv import load_dotenv

from travel_risk_scoring import calculate_travel_risk

load_dotenv()

RABBITMQ_HOST = os.getenv("RABBITMQ_HOST", "localhost")
RABBITMQ_PORT = int(os.getenv("RABBITMQ_PORT", "5672"))
RABBITMQ_USERNAME = os.getenv("RABBITMQ_USERNAME", "guest")
RABBITMQ_PASSWORD = os.getenv("RABBITMQ_PASSWORD", "guest")

TRAVEL_QUEUE = os.getenv(
    "RABBITMQ_TRAVEL_QUEUE",
    "travelguard.travel.created"
)

travel_consumer_thread = None
travel_stop_event = threading.Event()

def process_travel(message):

    print("\n======================================")
    print("MS AI : NOUVEAU VOYAGE RECU")
    print("======================================")

    print(json.dumps(message, indent=4, ensure_ascii=False))

    result = calculate_travel_risk(message)

    print("\n========== TRAVEL RISK SCORE ==========")
    print(f"Travel ID    : {result['travelId']}")
    print(f"Risk Score   : {result['riskScore']} / 100")
    print(f"Risk Level   : {result['riskLevel']}")
    print(f"Duration     : {result['durationDays']} jours")

    print("\nReasons :")
    for reason in result["reasons"]:
        print(f" - {reason}")

    print("\nRecommendations :")
    for recommendation in result["recommendations"]:
        print(f" - {recommendation}")

    print("======================================")

    return result

def start_rabbitmq_travel_consumer():

    print("MS AI : connexion RabbitMQ pour les voyages...")

    credentials = pika.PlainCredentials(
        RABBITMQ_USERNAME,
        RABBITMQ_PASSWORD
    )

    parameters = pika.ConnectionParameters(
        host=RABBITMQ_HOST,
        port=RABBITMQ_PORT,
        credentials=credentials,
        heartbeat=60,
        blocked_connection_timeout=30
    )

    connection = pika.BlockingConnection(parameters)
    channel = connection.channel()

    channel.queue_declare(
        queue=TRAVEL_QUEUE,
        durable=True
    )

    channel.basic_qos(prefetch_count=1)

    print(f"MS AI : écoute de la queue '{TRAVEL_QUEUE}'")

    try:
        for method, properties, body in channel.consume(
            queue=TRAVEL_QUEUE,
            auto_ack=False,
            inactivity_timeout=1
        ):

            if travel_stop_event.is_set():
                break

            if method is None:
                continue

            try:
                message = json.loads(body.decode("utf-8"))

                process_travel(message)

                channel.basic_ack(
                    delivery_tag=method.delivery_tag
                )

            except Exception as e:

                print(f"Erreur traitement voyage : {e}")

                channel.basic_nack(
                    delivery_tag=method.delivery_tag,
                    requeue=True
                )

    finally:
        if connection.is_open:
            connection.close()

        print("MS AI : Consumer Voyage arrêté.")

def run_travel_consumer():

    while not travel_stop_event.is_set():

        try:
            start_rabbitmq_travel_consumer()

        except Exception as e:

            if not travel_stop_event.is_set():
                print(f"Erreur RabbitMQ Voyage : {e}")
                print("Nouvelle tentative dans 5 secondes...")

                travel_stop_event.wait(5)

def start_travel_consumer():

    global travel_consumer_thread

    travel_stop_event.clear()

    travel_consumer_thread = threading.Thread(
        target=run_travel_consumer,
        daemon=True
    )

    travel_consumer_thread.start()

    print("MS AI : Consumer Voyage démarré.")

def stop_travel_consumer():

    travel_stop_event.set()

    if travel_consumer_thread is not None:
        travel_consumer_thread.join(timeout=5)

    print("MS AI : arrêt demandé au Consumer Voyage.")