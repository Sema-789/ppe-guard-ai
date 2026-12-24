import base64
import io
import json
from django.test import TestCase
from rest_framework.test import APIClient


def make_alg_none_token():
    header = base64.urlsafe_b64encode(json.dumps({"alg": "none", "typ": "JWT"}).encode()).decode().rstrip("=")
    payload = base64.urlsafe_b64encode(json.dumps({"user_id": 1}).encode()).decode().rstrip("=")
    return f"{header}.{payload}."


class Week9SecurityAndEdgeTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_protected_endpoint_rejects_anonymous(self):
        for path in ["/api/cameras/", "/api/detections/", "/api/analytics/overview/"]:
            r = self.client.get(path)
            self.assertIn(r.status_code, (401, 403, 404))

    def test_invalid_and_alg_none_jwt_rejected(self):
        for bad_token in ["invalid.token.value", make_alg_none_token()]:
            self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {bad_token}")
            r = self.client.get("/api/detections/")
            self.assertIn(r.status_code, (401, 403, 404))

    def test_detection_rejects_corrupt_file_without_500(self):
        fake = io.BytesIO(b"not-an-image")
        fake.name = "bad.txt"
        r = self.client.post("/api/detections/", {"image": fake}, format="multipart")
        self.assertNotEqual(r.status_code, 500)
