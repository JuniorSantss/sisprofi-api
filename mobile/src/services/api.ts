import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const API_URL =
  Platform.OS === "web"
    ? "http://localhost:8000/api/v1"
    : "http://192.168.7.4:8000/api/v1";

export async function loginAluno(username: string, password: string) {
  const response = await fetch(`${API_URL}/token/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username,
      password,
    }),
  });

  const texto = await response.text();

  let dados;

  try {
    dados = JSON.parse(texto);
  } catch {
    throw new Error("A API retornou uma resposta inválida.");
  }

  if (!response.ok) {
    throw new Error(dados?.detail || "Não foi possível realizar o login.");
  }

  return dados;
}

export async function cadastrarAluno(dados: {
  cpf_aluno: string;
  nome: string;
  contato: string;
  curso: string;
  programas: number[];
  username: string;
  password: string;
}) {
  const response = await fetch(`${API_URL}/alunos/cadastro/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(dados),
  });

  const resposta = await response.json();

  if (!response.ok) {
    const primeiraMensagem = Object.values(resposta)?.[0];

    if (Array.isArray(primeiraMensagem)) {
      throw new Error(primeiraMensagem[0]);
    }

    throw new Error("Não foi possível realizar o cadastro.");
  }

  return resposta;
}

export async function criarAgendamento(dados: {
  data: string;
  horario: string;
  motivo: string;
}) {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}/agendamentos/meu-agendamento/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...dados,
      status: "Agendado",
    }),
  });

  const resposta = await response.json();

  if (!response.ok) {
    const mensagem =
      resposta?.detail ||
      resposta?.non_field_errors?.[0] ||
      "Não foi possível realizar o agendamento.";

    if (
      mensagem.includes("must make a unique set") ||
      mensagem.includes("horário já está ocupado")
    ) {
      throw new Error(
        "Este horário já está reservado. Selecione outro horário disponível.",
      );
    }

    throw new Error(mensagem);
  }

  return resposta;
}

export async function listarProgramas() {
  const response = await fetch(`${API_URL}/programas/`);

  const dados = await response.json();

  if (!response.ok) {
    throw new Error("Não foi possível carregar os programas.");
  }

  return dados;
}

export async function buscarHorariosDisponiveis(data: string): Promise<{
  data: string;
  horarios_disponiveis: string[];
  horarios_ocupados: string[];
}> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(
    `${API_URL}/agendamentos/horarios-disponiveis/?data=${encodeURIComponent(data)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const resposta = await response.json();

  if (!response.ok) {
    throw new Error(
      resposta?.detail || "Não foi possível consultar os horários.",
    );
  }

  return resposta;
}

export type PerfilAluno = {
  cpf_aluno: string;
  nome: string;
  contato: string;
  curso: string;
  programas: number[];
  nomes_programas: string[];
  primeiro_acesso: boolean;
};

export async function buscarMeuPerfil(): Promise<PerfilAluno> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}/alunos/me/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const dados = await response.json();

  if (!response.ok) {
    throw new Error(
      dados?.detail || "Não foi possível carregar o perfil do aluno.",
    );
  }

  return dados;
}

export async function confirmarPerfilAluno(): Promise<PerfilAluno> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}/alunos/confirmar-perfil/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  const dados = await response.json();

  if (!response.ok) {
    throw new Error(dados?.detail || "Não foi possível confirmar o perfil.");
  }

  return dados;
}

export async function atualizarMeuPerfil(dados: {
  nome: string;
  contato: string;
  curso: string;
}): Promise<PerfilAluno> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}/alunos/me/`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });

  const resposta = await response.json();

  if (!response.ok) {
    throw new Error(resposta?.detail || "Não foi possível atualizar o perfil.");
  }

  return resposta;
}

export type DashboardAluno = {
  atendimentos_ativos: number;
  pendencias_abertas: number;
  agendamentos_concluidos: number;
};

export async function buscarDashboardAluno(): Promise<DashboardAluno> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}/alunos/dashboard/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const dados = await response.json();

  if (!response.ok) {
    throw new Error(
      dados?.detail || "Não foi possível carregar os dados do dashboard.",
    );
  }

  return dados;
}

export type AgendamentoAluno = {
  id: number;
  aluno: string;
  data: string;
  horario: string;
  motivo: string;
  status: string;
  nomes_programas: string[];
};

export async function listarMeusAgendamentos(): Promise<AgendamentoAluno[]> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}/agendamentos/meus-agendamentos/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const dados = await response.json();

  if (!response.ok) {
    throw new Error(
      dados?.detail || "Não foi possível consultar os agendamentos.",
    );
  }

  return dados;
}

export async function cancelarMeuAgendamento(
  id: number,
): Promise<AgendamentoAluno> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(
    `${API_URL}/agendamentos/${id}/cancelar-agendamento/`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const dados = await response.json();

  if (!response.ok) {
    throw new Error(
      dados?.detail || "Não foi possível cancelar o agendamento.",
    );
  }

  return dados;
}

export type PendenciaAluno = {
  id: number;
  atendimento: number;
  descricao: string;
  status: string;
  data_criacao: string;
  nomes_programas: string[];
  status_atendimento: string;
};

export async function listarMinhasPendencias(): Promise<PendenciaAluno[]> {
  const token = await AsyncStorage.getItem("access");

  if (!token) {
    throw new Error("Sessão não encontrada. Faça login novamente.");
  }

  const response = await fetch(`${API_URL}/pendencias/minhas-pendencias/`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const dados = await response.json();

  if (!response.ok) {
    throw new Error(
      dados?.detail || "Não foi possível consultar as pendências.",
    );
  }

  return dados;
}
