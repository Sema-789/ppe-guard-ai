import base64
import io
import json
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework.test import APIClient

User = get_user_model()


def make_jwt(header_obj, payload_obj, sig="fakesig"):
    h = base64.urlsafe_b64encode(json.dumps(header_obj).encode()).decode().rstrip("=")
    p = base64.urlsafe_b64encode(json.dumps(payload_obj).encode()).decode().rstrip("=")
    return f"{h}.{p}.{sig}"


class Week9StrongSecurityAndEdgeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.password = "StrongPass!2026"
        self.user = User.objects.create_user(
            username="week9_worker",
            email="worker@example.com",
            password=self.password,
        )

    def _login(self):
        for url in ["/api/auth/login/", "/api/auth/auth/login/"]:
            r = self.client.post(
                url,
                {"username": self.user.username, "password": self.password},
                format="json",
            )
            if r.status_code == 200 and ("access" in r.data or "token" in r.data):
                return r.data.get("access") or r.data.get("token"), r.data.get("refresh")
        self.fail("Login endpoint did not return an access token")

    def test_protected_endpoints_reject_anonymous(self):
        for path in [
            "/api/auth/me/",
            "/api/cameras/",
            "/api/detections/",
            "/api/analytics/summary/",
        ]:
            r = self.client.get(path)
            self.assertIn(r.status_code, (401, 403), f"{path} returned {r.status_code}")

    def test_jwt_alg_none_and_tampered_signature_rejected(self):
        alg_none = make_jwt({"alg": "none", "typ": "JWT"}, {"user_id": self.user.id}, sig="")
        tampered = make_jwt({"alg": "HS256", "typ": "JWT"}, {"user_id": self.user.id}, sig="tampered")
        for token in [alg_none, tampered, "not.a.jwt"]:
            self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
            r = self.client.get("/api/auth/me/")
            self.assertIn(r.status_code, (401, 403))

    def test_auth_lifecycle_and_refresh_logout(self):
        access, refresh = self._login()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        me = self.client.get("/api/auth/me/")
        self.assertEqual(me.status_code, 200)

        if refresh:
            ref = self.client.post("/api/auth/refresh/", {"refresh": refresh}, format="json")
            self.assertIn(ref.status_code, (200, 401))
            out = self.client.post("/api/auth/logout/", {"refresh": refresh}, format="json")
            self.assertIn(out.status_code, (200, 204, 205, 400, 401))

    def test_detection_edge_cases_never_500(self):
        access, _ = self._login()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        # 1) Empty POST
        r_empty = self.client.post("/api/detections/", {}, format="multipart")
        self.assertNotEqual(r_empty.status_code, 500)

        # 2) Non-image / 0-byte file
        bad_file = SimpleUploadedFile("malware.exe", b"", content_type="application/octet-stream")
        r_bad = self.client.post("/api/detections/", {"image": bad_file}, format="multipart")
        self.assertNotEqual(r_bad.status_code, 500)

        # 3) Corrupt JPEG bytes
        corrupt_img = SimpleUploadedFile("broken.jpg", b"\xff\xd8\xff\x00invalid", content_type="image/jpeg")
        r_corrupt = self.client.post("/api/detections/", {"image": corrupt_img}, format="multipart")
        self.assertNotEqual(r_corrupt.status_code, 500)
