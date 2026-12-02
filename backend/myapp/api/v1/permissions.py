from rest_framework.permissions import BasePermission


class IsFuncionario(BasePermission):
    message = "Acesso permitido somente para funcionários."

    def has_permission(self, request, view):
        return request.user.is_authenticated and hasattr(request.user, "funcionario")


class IsAluno(BasePermission):
    message = "Acesso permitido somente para alunos."

    def has_permission(self, request, view):
        return request.user.is_authenticated and hasattr(request.user, "aluno")
