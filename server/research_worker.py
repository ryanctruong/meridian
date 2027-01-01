import argparse
import logging
import signal
from threading import Event

import config
from services.research_execution_service import process_next_research
from src.utils.db import get_connection

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--once', action='store_true', help='Process at most one queued research run and exit.')
    args = parser.parse_args()
    if not config.DATABASE_URL or not config.GCP_PROJECT_ID:
        raise ValueError('Set DATABASE_URL and GCP_PROJECT_ID before starting the research worker.')
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s: %(message)s')
    # Provider URLs/keys and submitted questions must not appear in HTTP request logs.
    logging.getLogger('httpx').setLevel(logging.WARNING)
    stop = Event()
    for signum in (signal.SIGINT, signal.SIGTERM):
        signal.signal(signum, lambda *_: stop.set())
    logging.info('Watching the research queue. Press Ctrl+C to stop after the current run.')
    while not stop.is_set():
        try:
            with get_connection() as conn:
                processed = process_next_research(conn)
        except Exception as error:
            logging.error('Research queue unavailable (%s); retrying.', type(error).__name__)
            processed = False
        if args.once:
            break
        if not processed:
            stop.wait(3)

if __name__ == '__main__':
    main()
