"""Replay recorded chat turns or try a synthetic actor on localhost."""

import argparse
import csv
import http.server
import json
import threading
import time
from pathlib import Path

DEADLINE = 1.0
MAX_BODY = 64 * 1024


class Turns:
    def __init__(self):
        self.counts = {"on_time": 0, "late": 0, "failed": 0}
        self.lock = threading.Lock()

    def record(self, status, seconds):
        outcome = "failed"
        if status == 200:
            outcome = "on_time" if seconds <= DEADLINE else "late"
        with self.lock:
            self.counts[outcome] += 1

    def metrics(self):
        with self.lock:
            rows = [f'agent_turns_total{{outcome="{label}"}} {count}\n'
                    for label, count in self.counts.items()]
        return ("# HELP agent_turns_total Chat requests by outcome at the gateway.\n"
                "# TYPE agent_turns_total counter\n" + "".join(rows))


def replay(rows):
    turns = Turns()
    for row in csv.DictReader(rows, delimiter="\t"):
        if row["step"].startswith("turn "):
            turns.record(int(row["http"]), float(row["seconds"]))
    return turns


def demo_actor(message):
    """Synthetic input: never retains requests or calls another service."""
    if message == "demo-failure":
        return 503, b""
    return 200, b'{"reply":"local demo"}'


class Gateway(http.server.BaseHTTPRequestHandler):
    timeout = 30

    def reply(self, status, body, content_type="application/json"):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path != "/metrics":
            self.send_error(404)
            return
        self.reply(200, self.server.turns.metrics().encode(), "text/plain; version=0.0.4")

    def do_POST(self):
        if self.path != "/chat":
            self.send_error(404)
            return
        if self.headers.get_content_type() != "application/json":
            self.send_error(415)
            return
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BODY:
                self.send_error(413)
                return
            message = json.loads(self.rfile.read(size))["message"]
            if not isinstance(message, str) or not message.strip():
                raise ValueError
        except (ValueError, TypeError, KeyError, RecursionError):
            self.send_error(400)
            return

        start = time.monotonic()
        try:
            status, body = self.server.actor(message)
        except (OSError, TimeoutError):
            status, body = 502, b""
        self.server.turns.record(status, time.monotonic() - start)
        if status != 200:
            body = b'{"error":"actor request failed"}'
        self.reply(status, body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--replay", type=Path)
    mode.add_argument("--demo", action="store_true")
    parser.add_argument("--listen", type=int, default=8090)
    args = parser.parse_args()
    if args.replay:
        with args.replay.open(encoding="utf-8") as rows:
            print(replay(rows).metrics(), end="")
        return
    if not 0 <= args.listen <= 65535:
        parser.error("choose a port between 0 and 65535")
    with http.server.ThreadingHTTPServer(("127.0.0.1", args.listen), Gateway) as server:
        server.turns = Turns()
        server.actor = demo_actor
        print(f"http://127.0.0.1:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
