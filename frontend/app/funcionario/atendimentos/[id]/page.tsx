"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import type { ReactNode } from "react";

import {
  buscarAlunos,
  buscarAgendamentos,
  buscarAtendimentoPorId,
  buscarFuncionarioLogado,
  buscarPendencias,
  atualizarPendencia,
  criarPendencia,
  excluirPendencia,
  atualizarAtendimento,
} from "@/services/api";

type Atendimento = {
  id: number;
  agendamento: number;
  funcionario: string;
  data_atendimento: string;
  descricao: string;
  status: string;
};

type Aluno = {
  cpf_aluno: string;
  nome: string;
  curso: string;
  nomes_programas: string[];
};

type Agendamento = {
  id: number;
  aluno: string;
  data: string;
  horario: string;
  motivo: string;
  status: string;
};

type Pendencia = {
  id: number;
  atendimento: number;
  descricao: string;
  status: string;
};

type Funcionario = {
  cpf_func: string;
  nome: string;
};

function formatarData(data: string) {
  if (!data) return "-";

  const [ano, mes, dia] = data.split("-");

  return `${dia}/${mes}/${ano}`;
}

function StatusBadge({ status }: { status: string }) {
  const statusNormalizado = status.trim().toLowerCase();

  let estilo = "bg-[#64748B]";

  if (statusNormalizado === "em andamento" || statusNormalizado === "aberta") {
    estilo = "bg-[#2563EB]";
  }

  if (
    statusNormalizado === "com pendência" ||
    statusNormalizado === "com pendencia"
  ) {
    estilo = "bg-[#D97706]";
  }

  if (
    statusNormalizado === "concluído" ||
    statusNormalizado === "concluido" ||
    statusNormalizado === "concluída" ||
    statusNormalizado === "concluida"
  ) {
    estilo = "bg-[#16A34A]";
  }

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-[12px] font-bold text-white ${estilo}`}
    >
      {status}
    </span>
  );
}

function Detalhe({
  label,
  valor,
}: {
  label: string;
  valor: string | number | undefined;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-[#064F91]">{label}</p>

      <p className="mt-1 text-sm font-bold text-[#064F91]">{valor || "-"}</p>
    </div>
  );
}

export default function AtendimentoDetalhesPage() {
  const params = useParams();
  const router = useRouter();

  const atendimentoId = Number(params.id);

  const [atendimento, setAtendimento] = useState<Atendimento | null>(null);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [pendencias, setPendencias] = useState<Pendencia[]>([]);
  const [funcionario, setFuncionario] = useState<Funcionario | null>(null);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [modalPendencia, setModalPendencia] = useState(false);
  const [descricaoPendencia, setDescricaoPendencia] = useState("");
  const [modalConclusao, setModalConclusao] = useState(false);
  const [modalReabrir, setModalReabrir] = useState(false);
  const [erroConclusao, setErroConclusao] = useState("");
  const [modalExclusao, setModalExclusao] = useState(false);

  const [pendenciaSelecionada, setPendenciaSelecionada] =
    useState<Pendencia | null>(null);

  const [erroExclusao, setErroExclusao] = useState("");
  const [excluindo, setExcluindo] = useState(false);

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [
          atendimentoDados,
          alunosDados,
          agendamentosDados,
          pendenciasDados,
          funcionarioDados,
        ] = await Promise.all([
          buscarAtendimentoPorId(atendimentoId),
          buscarAlunos(),
          buscarAgendamentos(),
          buscarPendencias(),
          buscarFuncionarioLogado(),
        ]);

        setAtendimento(atendimentoDados);
        setAlunos(alunosDados);
        setAgendamentos(agendamentosDados);
        setPendencias(pendenciasDados);
        setFuncionario(funcionarioDados);
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar o atendimento.",
        );
      } finally {
        setCarregando(false);
      }
    }

    if (atendimentoId) {
      carregarDados();
    }
  }, [atendimentoId]);

  const agendamento = useMemo(() => {
    if (!atendimento) return undefined;

    return agendamentos.find((item) => item.id === atendimento.agendamento);
  }, [agendamentos, atendimento]);

  const aluno = useMemo(() => {
    if (!agendamento) return undefined;

    return alunos.find((item) => item.cpf_aluno === agendamento.aluno);
  }, [alunos, agendamento]);

  const pendenciasAtendimento = useMemo(() => {
    if (!atendimento) return [];

    return pendencias
      .filter((item) => item.atendimento === atendimento.id)
      .sort((a, b) => b.id - a.id);
  }, [pendencias, atendimento]);

  async function alternarPendencia(pendencia: Pendencia) {
    try {
      setErro("");

      const estaAberta = pendencia.status.trim().toLowerCase() === "aberta";

      const novoStatus = estaAberta ? "Concluída" : "Aberta";

      await atualizarPendencia(pendencia.id, {
        status: novoStatus,
      });

      const pendenciasAtualizadas = await buscarPendencias();

      setPendencias(pendenciasAtualizadas);

      const atendimentoAtualizado = await buscarAtendimentoPorId(atendimentoId);

      setAtendimento(atendimentoAtualizado);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar a pendência.",
      );
    }
  }

  async function confirmarExclusaoPendencia() {
    if (!pendenciaSelecionada || excluindo) return;

    try {
      setExcluindo(true);
      setErroExclusao("");

      await excluirPendencia(pendenciaSelecionada.id);

      const pendenciasAtualizadas = await buscarPendencias();
      setPendencias(pendenciasAtualizadas);

      const atendimentoAtualizado = await buscarAtendimentoPorId(atendimentoId);

      setAtendimento(atendimentoAtualizado);

      setModalExclusao(false);
      setPendenciaSelecionada(null);
    } catch (error) {
      setErroExclusao(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir a pendência.",
      );
    } finally {
      setExcluindo(false);
    }
  }

  async function adicionarPendencia() {
    if (!descricaoPendencia.trim()) {
      setErro("Informe a descrição da pendência.");
      return;
    }

    try {
      setErro("");

      await criarPendencia({
        atendimento: atendimentoId,
        descricao: descricaoPendencia.trim(),
        status: "Aberta",
        data_criacao: new Date().toISOString().split("T")[0],
      });

      const pendenciasAtualizadas = await buscarPendencias();
      setPendencias(pendenciasAtualizadas);

      const atendimentoAtualizado = await buscarAtendimentoPorId(atendimentoId);

      setAtendimento(atendimentoAtualizado);

      setDescricaoPendencia("");
      setModalPendencia(false);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível adicionar a pendência.",
      );
    }
  }

  async function concluirAtendimento() {
    try {
      setErroConclusao("");

      await atualizarAtendimento(atendimentoId, {
        status: "Concluído",
      });

      const atendimentoAtualizado = await buscarAtendimentoPorId(atendimentoId);

      setAtendimento(atendimentoAtualizado);
      setModalConclusao(false);
    } catch (error) {
      setErroConclusao(
        error instanceof Error
          ? error.message
          : "Não foi possível concluir o atendimento.",
      );
    }
  }

  async function reabrirAtendimento() {
    try {
      setErro("");

      await atualizarAtendimento(atendimentoId, {
        status: "Em andamento",
      });

      const atendimentoAtualizado = await buscarAtendimentoPorId(atendimentoId);

      setAtendimento(atendimentoAtualizado);
      setModalReabrir(false);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível reabrir o atendimento.",
      );
    }
  }

  return (
    <main className="h-screen w-screen overflow-hidden bg-white">
      <div className="flex h-full w-full overflow-hidden bg-white">
        {/* SIDEBAR */}
        <aside className="relative hidden w-[22%] min-w-[230px] max-w-[290px] shrink-0 overflow-hidden bg-[#0B5598] text-white lg:flex lg:flex-col">
          <div className="absolute left-0 top-0 z-20 h-full w-[14px] bg-[#FF681D]" />

          <div className="relative z-10 flex h-full flex-col px-6 pt-10 xl:px-8 xl:pt-12">
            <h1 className="ml-2 text-xl font-extrabold text-white xl:text-2xl">
              PROUNI E FIES
            </h1>

            <nav className="mt-8 flex flex-col gap-2">
              <MenuButton
                label="Dashboard"
                icon={<HomeIcon />}
                onClick={() => router.push("/funcionario/dashboard")}
              />

              <MenuButton
                label="Agendamentos"
                icon={<CalendarIcon />}
                onClick={() => router.push("/funcionario/agendamentos")}
              />

              <MenuButton
                label="Alunos"
                icon={<UserIcon />}
                onClick={() => router.push("/funcionario/alunos")}
              />

              <MenuButton
                label="Atendimentos"
                icon={<AttendanceIcon />}
                ativo
                onClick={() => router.push("/funcionario/atendimentos")}
              />

              <MenuButton
                label="Pendências"
                icon={<AlertIcon />}
                onClick={() => router.push("/funcionario/pendencias")}
              />

              <MenuButton
                label="Relatórios"
                icon={<ChartIcon />}
                onClick={() => router.push("/funcionario/relatorios")}
              />
            </nav>

            <div className="pointer-events-none mt-auto -mx-6 xl:-mx-8">
              <Image
                src="/images/predio-login.png"
                alt="Prédio acadêmico"
                width={650}
                height={400}
                className="h-auto w-full object-contain object-bottom opacity-90"
                priority
              />
            </div>
          </div>
        </aside>

        {/* CONTEÚDO */}
        <section className="min-w-0 flex-1 overflow-y-auto bg-white">
          <div className="px-5 py-7 sm:px-6 md:px-8 xl:px-10 xl:py-10">
            {carregando && (
              <p className="mb-5 text-sm font-semibold text-[#064F91]">
                Carregando atendimento...
              </p>
            )}
            {/* VOLTAR */}
            <button
              type="button"
              onClick={() => router.push("/funcionario/atendimentos")}
              className="mb-6 inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-[#064F91] bg-white px-5 py-3 text-sm font-extrabold text-[#064F91] shadow-sm transition-all duration-200 hover:bg-[#F3F8FD] hover:shadow-md"
            >
              <span className="text-lg">←</span>
              Voltar para atendimentos
            </button>

            {/* CABEÇALHO */}
            <div className="mb-6 rounded-2xl bg-[#064F91] px-7 py-6 text-white shadow-md">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-white/80">
                    Atendimento #{atendimento?.id}
                  </p>

                  <h1 className="mt-1 text-2xl font-black sm:text-3xl">
                    Detalhes do atendimento
                  </h1>

                  <p className="mt-2 text-sm text-white/80">
                    Consulte os dados do aluno e acompanhe o andamento do
                    atendimento.
                  </p>
                </div>

                {atendimento && (
                  <div className="shrink-0">
                    <StatusBadge status={atendimento.status} />
                  </div>
                )}
              </div>
            </div>

            {/* ERRO */}
            {erro && (
              <div className="mb-5 rounded-xl border border-red-300 bg-red-50 px-5 py-4 text-sm font-semibold text-red-700">
                {erro}
              </div>
            )}

            {/* CONTEÚDO */}
            {atendimento && agendamento && aluno && (
              <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
                {/* COLUNA PRINCIPAL */}
                <div className="space-y-6">
                  {/* DADOS DO ALUNO */}
                  <section className="rounded-xl border border-[#0B5598] bg-white p-6">
                    <div className="mb-5">
                      <h2 className="text-xl font-black text-[#064F91]">
                        Dados do aluno
                      </h2>

                      <p className="mt-1 text-sm text-[#6A8198]">
                        Informações relacionadas ao estudante atendido.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 border-t border-[#D6E2EE] pt-5 sm:grid-cols-2">
                      <Detalhe label="Aluno" valor={aluno.nome} />

                      <Detalhe label="CPF" valor={aluno.cpf_aluno} />

                      <Detalhe label="Curso" valor={aluno.curso} />

                      <Detalhe
                        label="Programa"
                        valor={aluno.nomes_programas?.join(", ")}
                      />
                    </div>
                  </section>

                  {/* DADOS DO ATENDIMENTO */}
                  <section className="rounded-xl border border-[#0B5598] bg-white p-6">
                    <div className="mb-5">
                      <h2 className="text-xl font-black text-[#064F91]">
                        Informações do atendimento
                      </h2>

                      <p className="mt-1 text-sm text-[#6A8198]">
                        Dados do agendamento e do atendimento atual.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 border-t border-[#D6E2EE] pt-5 sm:grid-cols-2">
                      <Detalhe
                        label="Responsável"
                        valor={funcionario?.nome || "Não identificado"}
                      />

                      <Detalhe
                        label="Agendamento"
                        valor={`${formatarData(
                          agendamento.data,
                        )} às ${agendamento.horario.slice(0, 5)}`}
                      />

                      <Detalhe label="Motivo" valor={agendamento.motivo} />

                      <Detalhe
                        label="Descrição"
                        valor={atendimento.descricao}
                      />
                    </div>
                  </section>

                  {/* PENDÊNCIAS */}
                  <section className="rounded-xl border border-[#0B5598] bg-white p-6">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h2 className="text-xl font-black text-[#064F91]">
                          Pendências
                        </h2>

                        <p className="mt-1 text-sm text-[#6A8198]">
                          Acompanhe as pendências registradas neste atendimento.
                        </p>
                      </div>

                      {atendimento.status !== "Concluído" && (
                        <button
                          type="button"
                          onClick={() => {
                            setErro("");
                            setDescricaoPendencia("");
                            setModalPendencia(true);
                          }}
                          className="h-[42px] cursor-pointer rounded-lg border border-[#2E71B8] bg-white px-5 text-sm font-extrabold text-[#064F91] transition hover:bg-[#F3F8FD]"
                        >
                          + Adicionar pendência
                        </button>
                      )}
                    </div>

                    <div className="mt-5 border-t border-[#D6E2EE] pt-5">
                      {pendenciasAtendimento.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#BFD1E1] bg-[#F8FBFE] px-5 py-6 text-center">
                          <p className="text-sm font-semibold text-[#6A8198]">
                            Nenhuma pendência registrada.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {pendenciasAtendimento.map((pendencia) => {
                            const pendenciaConcluida =
                              pendencia.status.trim().toLowerCase() ===
                              "concluída";

                            return (
                              <div
                                key={pendencia.id}
                                className="flex flex-col justify-between gap-4 rounded-xl border border-[#D6E2EE] bg-[#F8FBFE] px-5 py-4 sm:flex-row sm:items-center"
                              >
                                <div>
                                  <p className="text-sm font-extrabold text-[#064F91]">
                                    {pendencia.descricao}
                                  </p>

                                  <div className="mt-2">
                                    <StatusBadge status={pendencia.status} />
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-semibold text-[#6A8198]">
                                    {pendenciaConcluida
                                      ? "Concluída"
                                      : "Aberta"}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => alternarPendencia(pendencia)}
                                    className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${
                                      pendenciaConcluida
                                        ? "bg-green-500"
                                        : "bg-gray-300"
                                    }`}
                                    title={
                                      pendenciaConcluida
                                        ? "Reabrir pendência"
                                        : "Concluir pendência"
                                    }
                                  >
                                    <span
                                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${
                                        pendenciaConcluida
                                          ? "left-[22px]"
                                          : "left-0.5"
                                      }`}
                                    />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPendenciaSelecionada(pendencia);
                                      setErroExclusao("");
                                      setModalExclusao(true);
                                    }}
                                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#D6E2EE] bg-white text-red-600 transition-all duration-200 hover:border-red-300 hover:bg-red-50"
                                    title="Excluir pendência"
                                    aria-label="Excluir pendência"
                                  >
                                    <svg
                                      width="17"
                                      height="17"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      stroke="currentColor"
                                      strokeWidth="1.8"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    >
                                      <path d="M3 6h18" />
                                      <path d="M8 6V4h8v2" />
                                      <path d="M19 6l-1 14H6L5 6" />
                                      <path d="M10 10v6M14 10v6" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </section>
                </div>

                {/* AÇÕES */}
                <aside className="h-fit rounded-xl border border-[#0B5598] bg-white p-6 lg:sticky lg:top-6">
                  <h2 className="text-lg font-black text-[#064F91]">
                    Ações do atendimento
                  </h2>

                  <p className="mt-1 text-sm text-[#6A8198]">
                    Gerencie o andamento deste atendimento.
                  </p>

                  <div className="my-5 border-t border-[#D6E2EE]" />

                  <div className="space-y-3">
                    {atendimento.status !== "Concluído" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setErro("");
                            setDescricaoPendencia("");
                            setModalPendencia(true);
                          }}
                          className="h-[46px] w-full cursor-pointer rounded-lg border border-[#2E71B8] bg-white px-5 text-sm font-extrabold text-[#064F91] transition hover:bg-[#F3F8FD]"
                        >
                          Adicionar pendência
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setErroConclusao("");
                            setModalConclusao(true);
                          }}
                          className="h-[46px] w-full cursor-pointer rounded-lg bg-[#FF681D] px-5 text-sm font-extrabold text-white transition hover:bg-[#E95A0D]"
                        >
                          Concluir atendimento
                        </button>
                      </>
                    )}

                    {atendimento.status === "Concluído" && (
                      <button
                        type="button"
                        onClick={() => {
                          setErro("");
                          setModalReabrir(true);
                        }}
                        className="h-[46px] w-full cursor-pointer rounded-lg border border-[#2E71B8] bg-white px-5 text-sm font-extrabold text-[#064F91] transition hover:bg-[#F3F8FD]"
                      >
                        Reabrir atendimento
                      </button>
                    )}
                  </div>
                </aside>
              </div>
            )}

            {/* MODAL ADICIONAR PENDÊNCIA */}
            {modalPendencia && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
                onClick={() => setModalPendencia(false)}
              >
                <div
                  className="w-full max-w-[520px] rounded-2xl bg-white p-7 shadow-2xl"
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-black text-[#064F91]">
                        Adicionar pendência
                      </h3>

                      <p className="mt-1 text-sm text-[#064F91]">
                        Informe a pendência encontrada durante o atendimento.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setModalPendencia(false)}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-2xl text-[#064F91] hover:bg-[#F0F4F8]"
                    >
                      ×
                    </button>
                  </div>

                  <div className="my-5 border-t border-[#D6E2EE]" />

                  <label className="text-sm font-bold text-[#064F91]">
                    Descrição
                  </label>

                  <textarea
                    value={descricaoPendencia}
                    onChange={(event) =>
                      setDescricaoPendencia(event.target.value)
                    }
                    placeholder="Descreva a pendência"
                    className="mt-2 min-h-[120px] w-full resize-none rounded-lg border border-[#2E71B8] p-3 text-sm text-[#064F91] outline-none"
                  />

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setDescricaoPendencia("");
                        setModalPendencia(false);
                      }}
                      className="h-[44px] cursor-pointer rounded-lg border border-[#2E71B8] bg-white px-6 text-sm font-extrabold text-[#064F91] transition hover:bg-[#F3F8FD]"
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      onClick={adicionarPendencia}
                      className="h-[44px] cursor-pointer rounded-lg bg-[#FF681D] px-6 text-sm font-extrabold text-white transition hover:bg-[#E95A0D]"
                    >
                      Salvar pendência
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL EXCLUIR PENDÊNCIA */}
            {modalExclusao && pendenciaSelecionada && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
                onClick={() => {
                  if (!excluindo) setModalExclusao(false);
                }}
              >
                <div
                  className="w-full max-w-[500px] rounded-2xl bg-white p-7 shadow-2xl"
                  onClick={(event) => event.stopPropagation()}
                >
                  <h3 className="text-2xl font-black text-[#064F91]">
                    Excluir pendência
                  </h3>

                  <p className="mt-3 text-sm text-[#064F91]">
                    Tem certeza que deseja excluir esta pendência?
                  </p>

                  <div className="mt-4 rounded-lg border border-[#D6E2EE] bg-[#F4F8FC] px-4 py-3">
                    <p className="break-words text-sm font-bold text-[#064F91]">
                      {pendenciaSelecionada.descricao}
                    </p>
                  </div>

                  <p className="mt-3 text-xs font-medium text-red-600">
                    Esta ação não poderá ser desfeita.
                  </p>

                  {erroExclusao && (
                    <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                      {erroExclusao}
                    </div>
                  )}

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      disabled={excluindo}
                      onClick={() => {
                        setModalExclusao(false);
                        setPendenciaSelecionada(null);
                      }}
                      className="h-[44px] cursor-pointer rounded-lg border border-[#2E71B8] bg-white px-6 text-sm font-extrabold text-[#064F91] transition hover:bg-[#F3F8FD] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      disabled={excluindo}
                      onClick={confirmarExclusaoPendencia}
                      className="h-[44px] cursor-pointer rounded-lg bg-[#FF681D] px-6 text-sm font-extrabold text-white transition hover:bg-[#E95A0D] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {excluindo ? "Excluindo..." : "Excluir pendência"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL CONCLUIR */}
            {modalConclusao && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
                onClick={() => setModalConclusao(false)}
              >
                <div
                  className="w-full max-w-[500px] rounded-2xl bg-white p-7 shadow-2xl"
                  onClick={(event) => event.stopPropagation()}
                >
                  <h3 className="text-2xl font-black text-[#064F91]">
                    Concluir atendimento
                  </h3>

                  <p className="mt-3 text-sm text-[#064F91]">
                    Tem certeza que deseja concluir este atendimento?
                  </p>

                  {erroConclusao && (
                    <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                      {erroConclusao}
                    </div>
                  )}

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setModalConclusao(false)}
                      className="h-[44px] cursor-pointer rounded-lg border border-[#2E71B8] bg-white px-6 text-sm font-extrabold text-[#064F91]"
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      onClick={concluirAtendimento}
                      className="h-[44px] cursor-pointer rounded-lg bg-[#FF681D] px-6 text-sm font-extrabold text-white hover:bg-[#E95A0D]"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL REABRIR */}
            {modalReabrir && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4"
                onClick={() => setModalReabrir(false)}
              >
                <div
                  className="w-full max-w-[500px] rounded-2xl bg-white p-7 shadow-2xl"
                  onClick={(event) => event.stopPropagation()}
                >
                  <h3 className="text-2xl font-black text-[#064F91]">
                    Reabrir atendimento
                  </h3>

                  <p className="mt-3 text-sm text-[#064F91]">
                    Deseja reabrir este atendimento?
                  </p>

                  <div className="mt-6 flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setModalReabrir(false)}
                      className="h-[44px] cursor-pointer rounded-lg border border-[#2E71B8] bg-white px-6 text-sm font-extrabold text-[#064F91]"
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      onClick={reabrirAtendimento}
                      className="h-[44px] cursor-pointer rounded-lg bg-[#FF681D] px-6 text-sm font-extrabold text-white hover:bg-[#E95A0D]"
                    >
                      Reabrir atendimento
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

/* COMPONENTES DO MENU LATERAL */

function MenuButton({
  label,
  icon,
  ativo = false,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  ativo?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-[46px] cursor-pointer items-center gap-4 rounded-xl px-3 text-left transition-all duration-200 ${
        ativo ? "border border-white bg-white/20" : "hover:bg-white/10"
      }`}
    >
      {icon}

      <span className="text-sm font-medium xl:text-base">{label}</span>
    </button>
  );
}

/* ÍCONES */

function HomeIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="1.7"
    >
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9 21v-6h6v6" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="1.7"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="1.5"
    >
      <circle cx="12" cy="7" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7H4Z" />
    </svg>
  );
}

function AttendanceIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="1.7"
    >
      <rect x="4" y="3" width="14" height="17" rx="1" />
      <path d="M7 7h8M7 11h8M7 15h5" />
      <path d="M18 7h2v14H7v-1" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="1.8"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6M12 17h.01" />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="white"
      strokeWidth="1.7"
    >
      <path d="M4 3v18h17" />
      <path d="M7 17c2-1 2-8 5-8 3 0 2 7 7 7" />
    </svg>
  );
}
