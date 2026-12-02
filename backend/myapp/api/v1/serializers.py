from rest_framework import serializers
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction, IntegrityError

from myapp.models import (
    Aluno,
    Programa,
    Agendamento,
    Atendimento,
    Funcionario,
    Pendencia,
)


class ProgramaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Programa
        fields = "__all__"


class AlunoSerializer(serializers.ModelSerializer):

    nomes_programas = serializers.StringRelatedField(
        source="programas",
        many=True,
        read_only=True,
    )

    class Meta:
        model = Aluno
        fields = [
            "cpf_aluno",
            "nome",
            "contato",
            "curso",
            "programas",
            "nomes_programas",
            "primeiro_acesso",
        ]

        read_only_fields = ["primeiro_acesso"]


class CadastroAlunoSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        write_only=True,
        max_length=150,
        validators=[User.username_validator],
    )

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )

    class Meta:
        model = Aluno
        fields = [
            "cpf_aluno",
            "nome",
            "contato",
            "curso",
            "programas",
            "username",
            "password",
        ]

    def validate_username(self, value):
        value = User.normalize_username(value)

        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError(
                "Este nome de usuário já está cadastrado."
            )

        return value

    def validate_cpf_aluno(self, value):
        if len(value) != 11 or not value.isascii() or not value.isdigit():
            raise serializers.ValidationError("O CPF deve conter 11 números.")

        return value

    def validate_programas(self, value):
        if not value:
            raise serializers.ValidationError("Selecione pelo menos um programa.")

        return value

    def validate(self, data):
        usuario = User(
            username=data["username"],
            first_name=data.get("nome", ""),
        )

        try:
            validate_password(data["password"], user=usuario)
        except ValidationError as erro:
            raise serializers.ValidationError({"password": erro.messages})

        return data

    def create(self, validated_data):
        username = validated_data.pop("username")
        password = validated_data.pop("password")
        programas = validated_data.pop("programas", [])

        try:
            with transaction.atomic():
                usuario = User.objects.create_user(
                    username=username,
                    password=password,
                )

                aluno = Aluno.objects.create(
                    usuario=usuario,
                    **validated_data,
                )

                aluno.programas.set(programas)

        except IntegrityError:
            raise serializers.ValidationError(
                "Não foi possível concluir o cadastro. "
                "Verifique se o CPF ou usuário já está cadastrado."
            )

        return aluno


class FuncionarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Funcionario
        fields = [
            "usuario",
            "cpf_func",
            "nome",
            "email",
        ]

        read_only_fields = ["usuario"]


class AgendamentoSerializer(serializers.ModelSerializer):

    nomes_programas = serializers.StringRelatedField(
        source="aluno.programas",
        many=True,
        read_only=True,
    )

    class Meta:
        model = Agendamento
        fields = "__all__"

    def validate(self, data):
        aluno = data.get(
            "aluno",
            getattr(self.instance, "aluno", None),
        )

        data_agendamento = data.get(
            "data",
            getattr(self.instance, "data", None),
        )

        horario = data.get(
            "horario",
            getattr(self.instance, "horario", None),
        )

        status_agendamento = data.get(
            "status",
            getattr(self.instance, "status", "Agendado"),
        )

        # Impede a transferência de um agendamento para outro aluno.
        if self.instance and aluno != self.instance.aluno:
            raise serializers.ValidationError(
                "Não é possível alterar o aluno do agendamento."
            )

        # Mantém a regra de um agendamento ativo por aluno.
        if self.instance is None:
            if Agendamento.objects.filter(
                aluno=aluno,
                status="Agendado",
            ).exists():
                raise serializers.ValidationError(
                    "O aluno já possui um agendamento ativo."
                )

            if Atendimento.objects.filter(
                agendamento__aluno=aluno,
                status__in=["Em andamento", "Com pendência"],
            ).exists():
                raise serializers.ValidationError(
                    "O aluno já possui atendimento ativo."
                )

        # Verifica se a data e o horário já estão ocupados.
        if data_agendamento and horario and status_agendamento == "Agendado":
            agendamentos = Agendamento.objects.filter(
                data=data_agendamento,
                horario=horario,
            ).exclude(status__in=["Cancelado", "Cancelada"])

            if self.instance:
                agendamentos = agendamentos.exclude(pk=self.instance.pk)

            if agendamentos.exists():
                raise serializers.ValidationError(
                    "Este horário já está ocupado. Selecione outro."
                )

        return data


class AtendimentoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Atendimento
        fields = "__all__"

    def validate(self, data):
        agendamento = data.get(
            "agendamento",
            getattr(self.instance, "agendamento", None),
        )

        status = data.get(
            "status",
            getattr(self.instance, "status", None),
        )

        # Impede a transferência do atendimento para outro agendamento.
        if self.instance and agendamento != self.instance.agendamento:
            raise serializers.ValidationError(
                "Não é possível alterar o agendamento do atendimento."
            )

        if status in ["Em andamento", "Com pendência"]:
            aluno = agendamento.aluno

            atendimentos_ativos = Atendimento.objects.filter(
                agendamento__aluno=aluno,
                status__in=["Em andamento", "Com pendência"],
            )

            if self.instance:
                atendimentos_ativos = atendimentos_ativos.exclude(id=self.instance.id)

            if atendimentos_ativos.exists():
                raise serializers.ValidationError(
                    "Este aluno já possui outro atendimento ativo."
                )

        if self.instance is None:
            if agendamento.status != "Agendado":
                raise serializers.ValidationError(
                    "Só é possível iniciar atendimento para um " "agendamento ativo."
                )

        if status == "Concluído" and self.instance:
            possui_pendencia_aberta = self.instance.pendencias.exclude(
                status="Concluída"
            ).exists()

            if possui_pendencia_aberta:
                raise serializers.ValidationError(
                    "Não é possível concluir o atendimento enquanto "
                    "houver pendências abertas."
                )

        return data

    @transaction.atomic
    def create(self, validated_data):
        atendimento = Atendimento.objects.create(**validated_data)

        agendamento = atendimento.agendamento
        agendamento.status = "Concluído"
        agendamento.save(update_fields=["status"])

        return atendimento


class PendenciaSerializer(serializers.ModelSerializer):

    nomes_programas = serializers.StringRelatedField(
        source="atendimento.agendamento.aluno.programas",
        many=True,
        read_only=True,
    )

    status_atendimento = serializers.CharField(
        source="atendimento.status",
        read_only=True,
    )

    class Meta:
        model = Pendencia
        fields = "__all__"

    def validate(self, data):
        atendimento = data.get(
            "atendimento",
            getattr(self.instance, "atendimento", None),
        )

        # Impede a transferência da pendência para outro atendimento.
        if self.instance and atendimento != self.instance.atendimento:
            raise serializers.ValidationError(
                "Não é possível alterar o atendimento da pendência."
            )

        if atendimento.status not in [
            "Em andamento",
            "Com pendência",
        ]:
            raise serializers.ValidationError(
                "Só é possível registrar ou alterar pendências "
                "em um atendimento ativo."
            )

        return data

    @transaction.atomic
    def create(self, validated_data):
        pendencia = Pendencia.objects.create(**validated_data)

        atendimento = pendencia.atendimento
        atendimento.status = "Com pendência"
        atendimento.save(update_fields=["status"])

        return pendencia

    @transaction.atomic
    def update(self, instance, validated_data):
        pendencia = super().update(
            instance,
            validated_data,
        )

        atendimento = pendencia.atendimento

        possui_pendencia_aberta = (
            Pendencia.objects.filter(atendimento=atendimento)
            .exclude(status="Concluída")
            .exists()
        )

        if possui_pendencia_aberta:
            atendimento.status = "Com pendência"
        else:
            atendimento.status = "Em andamento"

        atendimento.save(update_fields=["status"])

        return pendencia
