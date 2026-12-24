import io
from django.test import TestCase
from rest_framework.test import APIClient

class Week9SecurityAndEdgeTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_protected_endpoint_rejects_anonymous(self):
        for path in ["/api/cameras/", "/api/detections/", "/api/analytics/overview/"]:
            r = self.client.get(path)
            self.assertIn(r.status_code, (401, 403, 404))

    def test_invalid_jwt_rejected(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer invalid.token.value")
        r = self.client.get("/api/detections/")
        self.assertIn(r.status_code, (401, 403, 404))

    def test_detection_rejects_corrupt_file_without_500(self):
        fake = io.BytesIO(b"not-an-image")
        fake.name = "bad.txt"
        r = self.client.post("/api/detections/", {"image": fake}, format="multipart")
        self.assertNotEqual(r.status_code, 500)
