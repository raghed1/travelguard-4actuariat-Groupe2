
import json
import os
import threading

import pika
from dotenv import load_dotenv

from risk_scoring import calculate_risk

load_dotenv()

RABBITMQ_HOST = os.getenv("RABBITMQ_HOST", "localhost")
RABBITMQ_PORT = int(os.getenv("RABBITMQ_PORT", "5672"))
RABBITMQ_USERNAME = os.getenv("RABBITMQ_USERNAME", "guest")
RABBITMQ_PASSWORD = os.getenv("RABBITMQ_PASSWORD", "guest")

RABBITMQ_QUEUE = os.getenv(
    "RABBITMQ_QUEUE",
    "travelguard.contract.finalized"
)

consumer_thread = None
stop_event = threading.Event()


def process_contract(message):
    """
    Réception du contrat finalisé et calcul du score de risque.
    """

    contract_id = message.get("contractId")

    print("\n======================================")
    print("MS AI : CONTRAT FINALISE RECU")
    print("======================================")

    print(f"Contract ID : {contract_id}")
    print("Informations du contrat :")
    print(json.dumps(message, indent=4, ensure_ascii=False))

    # Calcul du risque
    result = calculate_risk(message)

    print("\n========== SCORING TRAVELGUARD ==========")
    print(f"Contract ID : {result['contractId']}")
    print(f"Risk Score  : {result['riskScore']} / 100")
    print(f"Risk Level  : {result['riskLevel']}")
    print(f"Duration    : {result['durationDays']} days")

    print("Risk Reasons :")

    for reason in result["reasons"]:
        print(f" - {reason}")

    print("========================================\n")

    return result


def start_rabbitmq_consumer():

    print("MS AI : connexion à RabbitMQ...")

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
        queue=RABBITMQ_QUEUE,
        durable=True
    )

    channel.basic_qos(prefetch_count=1)

    print(f"MS AI : écoute de la queue '{RABBITMQ_QUEUE}'")

    try:
        for method, properties, body in channel.consume(
            queue=RABBITMQ_QUEUE,
            auto_ack=False,
            inactivity_timeout=1
        ):

            if stop_event.is_set():
                break

            if method is None:
                continue

            try:
                message = json.loads(body.decode("utf-8"))

                # Appel du moteur de scoring
                result = process_contract(message)

                # ACK : le traitement a réussi
                channel.basic_ack(
                    delivery_tag=method.delivery_tag
                )

            except Exception as e:

                print(f"Erreur de traitement du message : {e}")

                # NACK : message non traité
                channel.basic_nack(
                    delivery_tag=method.delivery_tag,
                    requeue=True
                )

    finally:
        if connection.is_open:
            connection.close()

        print("MS AI : Consumer RabbitMQ arrêté.")


def run_consumer():

    while not stop_event.is_set():

        try:
            start_rabbitmq_consumer()

        except Exception as e:

            if not stop_event.is_set():
                print(f"Erreur RabbitMQ : {e}")
                print("Nouvelle tentative dans 5 secondes...")

                stop_event.wait(5)


def start_consumer():

    global consumer_thread

    stop_event.clear()

    consumer_thread = threading.Thread(
        target=run_consumer,
        daemon=True
    )

    consumer_thread.start()

    print("MS AI : thread Consumer démarré.")


def stop_consumer():

    stop_event.set()

    if consumer_thread is not None:
        consumer_thread.join(timeout=5)

    print("MS AI : arrêt demandé au Consumer.")
