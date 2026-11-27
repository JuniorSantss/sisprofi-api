from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from datetime import date
from django.db import IntegrityError, transaction

from myapp.models import (
    Aluno,
    Programa,
    Agendamento,
    Atendimento,
    Funcionario,
    Pendencia
)

from .serializers import (
    AlunoSerializer,
    CadastroAlunoSerializer,
    ProgramaSerializer,
    AgendamentoSerializer,
    AtendimentoSerializer,
    FuncionarioSerializer,
    PendenciaSerializer
)


class AlunoViewSet(viewsets.ModelViewSet):
    queryset = Aluno.objects.all()
    serializer_class = AlunoSerializer
    permission_classes = [IsAuthenticated]

    @action(
        detail=False,
        methods=["post"],
        permission_classes=[AllowAny],
        url_path="cadastro",
    )
    def cadastro(self, request):
        serializer = CadastroAlunoSerializer(data=request.data)

        serializer.is_valid(raise_exception=True)
        aluno = serializer.save()

        return Response(
            AlunoSerializer(aluno).data,
            status=status.HTTP_201_CREATED,
        )
    @action(
        detail=False,
        methods=["get"],
        permission_classes=[IsAuthenticated],
        url_path="me",
    )
    def me(self, request):
        try:
            aluno = request.user.aluno
        except Aluno.DoesNotExist:
            return Response(
                {"detail": "O usuário autenticado não está vinculado a um aluno."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = self.get_serializer(aluno)
        return Response(serializer.data)

class ProgramaViewSet(viewsets.ModelViewSet):
    queryset = Programa.objects.all()
    serializer_class = ProgramaSerializer

    def get_permissions(self):
        if self.action == "list":
            return [AllowAny()]

        return [IsAuthenticated()]


class AgendamentoViewSet(viewsets.ModelViewSet):
    queryset = Agendamento.objects.all()
    serializer_class = AgendamentoSerializer
    permission_classes = [IsAuthenticated]

    @action(
        detail=False,
        methods=["get"],
        permission_classes=[IsAuthenticated],
        url_path="horarios-disponiveis",
    )
    def horarios_disponiveis(self, request):
        data_str = request.query_params.get("data")

        if not data_str:
            return Response(
                {"detail": "Informe uma data."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            data_selecionada = date.fromisoformat(data_str)
        except ValueError:
            return Response(
                {"detail": "Data inválida."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        horarios_fixos = [
            "08:00", "09:00", "10:00", "11:00",
            "14:00", "15:00", "16:00", "17:00",
        ]

        agendamentos = Agendamento.objects.filter(
            data=data_selecionada
        ).exclude(
            status="Agendado"
        )

        ocupados = {
            item.strftime("%H:%M")
            for item in agendamentos.values_list(
                "horario", flat=True
            )
        }

        disponiveis = [
            horario
            for horario in horarios_fixos
            if horario not in ocupados
        ]

        return Response({
            "data": data_str,
            "horarios_disponiveis": disponiveis,
            "horarios_ocupados": sorted(ocupados),
        })

    @action(
        detail=False,
        methods=["post"],
        permission_classes=[IsAuthenticated],
        url_path="meu-agendamento",
    )
    def meu_agendamento(self, request):
        try:
            aluno = request.user.aluno
        except Aluno.DoesNotExist:
            return Response(
                {"detail": "O usuário autenticado não está vinculado a um aluno."},
                status=status.HTTP_404_NOT_FOUND,
            )

        dados = request.data.copy()
        dados["aluno"] = aluno.cpf_aluno
        dados["status"] = "Agendado"

        serializer = AgendamentoSerializer(data=dados)
        serializer.is_valid(raise_exception=True)

        try:
            with transaction.atomic():
                agendamento = serializer.save()
        except IntegrityError:
            return Response(
                {
                    "detail": (
                        "Não foi possível reservar este horário. "
                        "Atualize a disponibilidade e tente novamente."
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response(
            AgendamentoSerializer(agendamento).data,
            status=status.HTTP_201_CREATED,
        )


class AtendimentoViewSet(viewsets.ModelViewSet):
    queryset = Atendimento.objects.all()
    serializer_class = AtendimentoSerializer
    permission_classes = [IsAuthenticated]


class FuncionarioViewSet(viewsets.ModelViewSet):
    queryset = Funcionario.objects.all()
    serializer_class = FuncionarioSerializer
    permission_classes = [IsAuthenticated]

    @action(
        detail=False,
        methods=["get"],
        permission_classes=[IsAuthenticated],
        url_path="me"
    )

    def me(self, request):
        try:
            funcionario = request.user.funcionario

        except Funcionario.DoesNotExist:
            return Response(
                {
                    "detail": "O usuário autenticado não está vinculado a um funcionário."
                },
                status=status.HTTP_404_NOT_FOUND
            )
        serializer = self.get_serializer(funcionario)

        return Response(serializer.data)


class PendenciaViewSet(viewsets.ModelViewSet):
    queryset = Pendencia.objects.all()
    serializer_class = PendenciaSerializer
    permission_classes = [IsAuthenticated]

    def perform_destroy(self, instance):
        atendimento = instance.atendimento

        instance.delete()

        if atendimento.status == 'Concluído':
            return

        possui_pendencia_aberta = Pendencia.objects.filter(
            atendimento=atendimento
        ).exclude(
            status='Concluída'
        ).exists()

        if possui_pendencia_aberta:
            atendimento.status = 'Com pendência'
        else:
            atendimento.status = 'Em andamento'

        atendimento.save(update_fields=['status'])