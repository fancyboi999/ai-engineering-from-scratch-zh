import http.client
import http.server
import threading
import unittest
from contextlib import closing, contextmanager
from pathlib import Path
from unittest.mock import Mock, patch

from gateway import Gateway, Turns, demo_actor, replay

RECORDED = Path(__file__).resolve().parents[2] / "lab/N-demos/stateful-agent"


@contextmanager
def serve():
    with http.server.ThreadingHTTPServer(("127.0.0.1", 0), Gateway) as server:
        server.actor = Mock(wraps=demo_actor)
        server.turns = Turns()
        thread = threading.Thread(target=server.serve_forever, args=(0.01,))
        thread.start()
        try:
            yield server
        finally:
            server.shutdown()
            thread.join()


class GatewayTests(unittest.TestCase):
    def test_recordings_skip_notes(self):
        for fidelity, late in [("memory", 0), ("volumes", 4)]:
            with self.subTest(fidelity=fidelity):
                with (RECORDED / f"session-{fidelity}.tsv").open() as rows:
                    turns = replay(rows)
                self.assertEqual(turns.counts, {"on_time": 8 - late, "late": late, "failed": 0})

    def test_inclusive_deadline_and_single_outcome(self):
        turns = Turns()
        turns.record(200, 1.0)
        turns.record(200, 1.01)
        turns.record(503, 5)
        self.assertEqual(turns.counts, {"on_time": 1, "late": 1, "failed": 1})

    def request(self, gateway, method, path, body=None):
        headers = {"Content-Type": "application/json", "Authorization": "unused"}
        with closing(http.client.HTTPConnection(*gateway.server_address, timeout=3)) as client:
            client.request(method, path, body, headers)
            response = client.getresponse()
            return response.status, response.read()

    def test_only_chat_reaches_actor(self):
        with serve() as gateway:
            self.assertEqual(self.request(gateway, "GET", "/history")[0], 404)
            self.assertEqual(self.request(gateway, "POST", "/chat", b"{}")[0], 400)
            data = b'{"message":"hello","actor":"unrelated"}'
            self.assertEqual(self.request(gateway, "POST", "/chat", data),
                             (200, b'{"reply":"local demo"}'))
            gateway.actor.assert_called_once_with("hello")
            self.assertEqual(gateway.turns.counts, {"on_time": 1, "late": 0, "failed": 0})

    def test_excessive_json_nesting_is_a_bad_request(self):
        with serve() as gateway, patch("gateway.json.loads", side_effect=RecursionError):
            status, _ = self.request(gateway, "POST", "/chat", b'{"message":"hello"}')
            self.assertEqual(status, 400)
            self.assertEqual(sum(gateway.turns.counts.values()), 0)

    def test_count_one_failure_without_retry(self):
        with serve() as gateway:
            status, body = self.request(gateway, "POST", "/chat", b'{"message":"demo-failure"}')
            self.assertEqual((status, body), (503, b'{"error":"actor request failed"}'))
            gateway.actor.assert_called_once_with("demo-failure")
            status, metrics = self.request(gateway, "GET", "/metrics")
            self.assertEqual(status, 200)
            self.assertIn(b'agent_turns_total{outcome="failed"} 1', metrics)
            self.assertNotIn(b"demo-failure", metrics)
            self.assertEqual(sum(gateway.turns.counts.values()), 1)

    def test_timeout_returns_one_failure(self):
        with serve() as gateway:
            gateway.actor.side_effect = TimeoutError
            status, _ = self.request(gateway, "POST", "/chat", b'{"message":"hello"}')
            self.assertEqual(status, 502)
            gateway.actor.assert_called_once_with("hello")
            self.assertEqual(gateway.turns.counts, {"on_time": 0, "late": 0, "failed": 1})
