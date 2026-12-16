from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

User = get_user_model()


def _serialize_user(user):
    role = "admin" if (user.is_staff or user.is_superuser) else "worker"
    full_name = f"{user.first_name} {user.last_name}".strip() or user.username
    return {
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "name": full_name,
        "role": role,
    }


class RegisterView(APIView):
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        username = (request.data.get("username") or "").strip()
        password = request.data.get("password") or ""
        name = (request.data.get("name") or "").strip()
        email = (request.data.get("email") or "").strip()

        if not username or len(username) < 3:
            return Response(
                {"detail": "Kullanıcı adı en az 3 karakter olmalıdır."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not password or len(password) < 6:
            return Response(
                {"detail": "Şifre en az 6 karakter olmalıdır."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if User.objects.filter(username__iexact=username).exists():
            return Response(
                {"detail": "Bu kullanıcı adı zaten kayıtlı."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        parts = name.split(" ", 1)
        first_name = parts[0] if parts and parts[0] else username
        last_name = parts[1] if len(parts) > 1 else ""

        user = User.objects.create_user(
            username=username,
            password=password,
            email=email,
            first_name=first_name,
            last_name=last_name,
            is_staff=False,
        )
        return Response(
            {"user": _serialize_user(user), "message": "Kayıt başarılı."},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        username = (request.data.get("username") or "").strip()
        password = request.data.get("password") or ""
        expected_role = (request.data.get("role") or "").strip().lower()

        if not username or not password:
            return Response(
                {"detail": "Kullanıcı adı ve şifre zorunludur."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = authenticate(request, username=username, password=password)
        if user is None:
            return Response(
                {"detail": "Kullanıcı adı veya şifre hatalı."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        user_role = "admin" if (user.is_staff or user.is_superuser) else "worker"
        if expected_role == "admin" and user_role != "admin":
            return Response(
                {"detail": "Bu hesap yönetici yetkisine sahip değil."},
                status=status.HTTP_403_FORBIDDEN,
            )

        return Response(
            {"user": _serialize_user(user)},
            status=status.HTTP_200_OK,
        )

class LogoutView(APIView):
    def post(self, request):
        return Response({"detail": "Çıkış yapıldı."}, status=status.HTTP_200_OK)


class MeView(APIView):
    def get(self, request):
        if not request.user or not request.user.is_authenticated:
            return Response({"detail": "Kimlik doğrulanmadı."}, status=status.HTTP_401_UNAUTHORIZED)
        return Response({"user": _serialize_user(request.user)}, status=status.HTTP_200_OK)
