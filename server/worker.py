import argparse
import logging
import signal
from threading import Event

import config
from services.rag_service import process_next_document, validate_worker_config
from src.utils.db import get_connection

logger = logging.getLogger(__name__)

def run_worker(stop: Event):
    validate_worker_config()
    if not config.DATABASE_URL or not config.GCP_PROJECT_ID:
        raise ValueError('Set DATABASE_URL and GCP_PROJECT_ID before starting the worker.')
    logger.info('Watching the document processing queue. Press Ctrl+C to stop.')
    while not stop.is_set():
        try:
            # Reconnect on each job/poll so a failed DB connection or Neon
            # suspension cannot permanently stop the worker.
            with get_connection() as conn:
                processed = process_next_document(conn)
            if processed:
                continue
        except Exception:
            logger.exception('Document processing failed; the durable queue will be retried.')
        stop.wait(config.RAG_POLL_SECONDS)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--once', action='store_true', help='Process at most one due job and exit.')
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s: %(message)s')
    if args.once:
        validate_worker_config()
        with get_connection() as conn:
            process_next_document(conn)
        return
    stop = Event()
    for signum in (signal.SIGINT, signal.SIGTERM):
        signal.signal(signum, lambda *_: stop.set())
    run_worker(stop)


if __name__ == '__main__':
    main()
