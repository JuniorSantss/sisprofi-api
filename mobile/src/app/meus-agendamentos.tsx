import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { useRouter, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";

import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  listarMeusAgendamentos,
  cancelarMeuAgendamento,
  type AgendamentoAluno,
} from "../services/api";

export default function MeusAgendamentosScreen() {
  const router = useRouter();
  const { novoAgendamentoId } = useLocalSearchParams<{
    novoAgendamentoId?: string;
  }>();

  const [agendamentos, setAgendamentos] = useState<AgendamentoAluno[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [agendamentoDetalhes, setAgendamentoDetalhes] =
    useState<AgendamentoAluno | null>(null);

  const [agendamentoCancelar, setAgendamentoCancelar] =
    useState<AgendamentoAluno | null>(null);

  const [cancelando, setCancelando] = useState(false);

  const [filtro, setFiltro] = useState<"Todos" | "Ativos" | "Finalizados">(
    "Todos",
  );

  async function carregarAgendamentos() {
    try {
      setCarregando(true);
      setErro("");

      const dados = await listarMeusAgendamentos();

      setAgendamentos(dados);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar os agendamentos.",
      );
    } finally {
      setCarregando(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      carregarAgendamentos();
    }, []),
  );

  async function confirmarCancelamento() {
    if (!agendamentoCancelar || cancelando) return;

    try {
      setCancelando(true);

      const atualizado = await cancelarMeuAgendamento(agendamentoCancelar.id);

      setAgendamentos((anteriores) =>
        anteriores.map((item) =>
          item.id === atualizado.id ? atualizado : item,
        ),
      );

      setAgendamentoCancelar(null);

      Alert.alert("Sucesso", "Agendamento cancelado com sucesso.");
    } catch (error) {
      Alert.alert(
        "Erro",
        error instanceof Error
          ? error.message
          : "Não foi possível cancelar o agendamento.",
      );
    } finally {
      setCancelando(false);
    }
  }

  const possuiAgendamentoAtivo = agendamentos.some(
    (item) => item.status === "Agendado",
  );

  const agendamentosFiltrados = agendamentos
    .filter((item) => {
      if (filtro === "Ativos") {
        return item.status === "Agendado";
      }

      if (filtro === "Finalizados") {
        return item.status !== "Agendado";
      }

      return true;
    })
    .sort((a, b) => {
      if (String(a.id) === novoAgendamentoId) return -1;
      if (String(b.id) === novoAgendamentoId) return 1;

      return 0;
    });

  return (
    <View style={styles.container}>
      {/* CABEÇALHO */}
      <View style={styles.cabecalho}>
        <View style={styles.faixaLaranja} />

        <Text style={styles.textoPrograma}>PROUNI E FIES</Text>

        <Text style={styles.titulo}>Meus agendamentos</Text>

        <Text style={styles.subtitulo}>
          Consulte e acompanhe seus{"\n"}
          agendamentos de atendimento
        </Text>

        <Ionicons
          name="school-outline"
          size={90}
          color="#1664A5"
          style={styles.iconeCabecalho}
        />
      </View>

      {/* CONTEÚDO PRINCIPAL */}
      <View style={styles.painel}>
        {novoAgendamentoId &&
          agendamentos.some(
            (item) => String(item.id) === novoAgendamentoId,
          ) && (
            <View style={styles.avisoSucesso}>
              <Ionicons
                name="checkmark-circle-outline"
                size={26}
                color="#16A34A"
              />

              <View style={{ flex: 1 }}>
                <Text style={styles.tituloSucesso}>
                  Agendamento realizado com sucesso!
                </Text>

                <Text style={styles.descricaoSucesso}>
                  Seu agendamento foi registrado. Confira os dados abaixo.
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => router.setParams({ novoAgendamentoId: "" })}
                accessibilityLabel="Fechar aviso"
              >
                <Ionicons name="close-outline" size={20} color="#16A34A" />
              </TouchableOpacity>
            </View>
          )}
        {/* CARD INFORMATIVO */}
        <View style={styles.cardInformativo}>
          <Ionicons
            name="information-circle-outline"
            size={26}
            color="#064F91"
          />

          <View style={styles.textosInformativos}>
            <Text style={styles.tituloInformativo}>Um agendamento por vez</Text>

            <Text style={styles.descricaoInformativa}>
              Você pode possuir apenas um agendamento ativo por vez.
            </Text>
          </View>
        </View>
        {/* FILTROS */}
        <View style={styles.filtros}>
          {(["Todos", "Ativos", "Finalizados"] as const).map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.botaoFiltro,
                filtro === item && styles.botaoFiltroAtivo,
              ]}
              onPress={() => setFiltro(item)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.textoFiltro,
                  filtro === item && styles.textoFiltroAtivo,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {/* LISTAGEM DOS AGENDAMENTOS */}
        <ScrollView
          style={styles.listaAgendamentos}
          contentContainerStyle={styles.conteudoLista}
          showsVerticalScrollIndicator={true}
        >
          {carregando ? (
            <ActivityIndicator size="large" color="#064F91" />
          ) : erro ? (
            <Text style={styles.textoErro}>{erro}</Text>
          ) : agendamentosFiltrados.length === 0 ? (
            <Text style={styles.listaVazia}>
              Nenhum agendamento encontrado.
            </Text>
          ) : (
            agendamentosFiltrados.map((item) => (
              <CardAgendamento
                key={item.id}
                agendamento={item}
                onDetalhes={() => setAgendamentoDetalhes(item)}
                onCancelar={() => setAgendamentoCancelar(item)}
              />
            ))
          )}
        </ScrollView>

        {/* AÇÕES INFERIORES */}
        <View style={styles.acoesInferiores}>
          {possuiAgendamentoAtivo && (
            <View style={styles.avisoBloqueio}>
              <Ionicons name="alert-circle-outline" size={24} color="#FF681D" />

              <Text style={styles.textoAvisoBloqueio}>
                Você possui um agendamento ativo. Finalize ou cancele seu
                agendamento atual antes de realizar um novo.
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.botaoNovoAgendamento,
              (possuiAgendamentoAtivo || carregando || !!erro) &&
                styles.botaoDesabilitado,
            ]}
            disabled={possuiAgendamentoAtivo || carregando || !!erro}
            onPress={() => router.push("/agendamento")}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={21} color="#FFFFFF" />

            <Text style={styles.textoNovoAgendamento}>Novo agendamento</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.botaoVoltar}
            onPress={() => router.dismissTo("/dashboard")}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back-outline" size={20} color="#064F91" />

            <Text style={styles.textoBotaoVoltar}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MODAL DE DETALHES */}
      <Modal
        visible={agendamentoDetalhes !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setAgendamentoDetalhes(null)}
      >
        <View style={styles.fundoModal}>
          <View style={styles.cardModal}>
            <Ionicons name="calendar-outline" size={45} color="#064F91" />

            <Text style={styles.tituloModal}>Detalhes do agendamento</Text>

            {agendamentoDetalhes && (
              <View style={styles.conteudoDetalhes}>
                <View style={styles.linhaColunas}>
                  <View style={styles.colunaInformacao}>
                    <LinhaInformacao
                      icone="calendar-outline"
                      titulo="Data"
                      valor={agendamentoDetalhes.data
                        .split("-")
                        .reverse()
                        .join("/")}
                    />
                  </View>

                  <View style={styles.colunaInformacao}>
                    <LinhaInformacao
                      icone="time-outline"
                      titulo="Horário"
                      valor={agendamentoDetalhes.horario.slice(0, 5)}
                    />
                  </View>
                </View>

                <LinhaInformacao
                  icone="school-outline"
                  titulo="Programa(s)"
                  valor={
                    agendamentoDetalhes.nomes_programas?.join(" e ") ||
                    "Não informado"
                  }
                />

                <LinhaInformacao
                  icone="document-text-outline"
                  titulo="Motivo do atendimento"
                  valor={agendamentoDetalhes.motivo}
                />

                <LinhaInformacao
                  icone="information-circle-outline"
                  titulo="Status"
                  valor={agendamentoDetalhes.status}
                />
              </View>
            )}

            <TouchableOpacity
              style={styles.botaoFecharDetalhes}
              onPress={() => setAgendamentoDetalhes(null)}
              activeOpacity={0.8}
            >
              <Text style={styles.textoFecharDetalhes}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL DE CANCELAMENTO */}
      <Modal
        visible={agendamentoCancelar !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!cancelando) {
            setAgendamentoCancelar(null);
          }
        }}
      >
        <View style={styles.fundoModal}>
          <View style={styles.cardModal}>
            <Ionicons name="alert-circle-outline" size={48} color="#FF681D" />

            <Text style={styles.tituloModal}>Cancelar agendamento?</Text>

            <Text style={styles.descricaoModal}>
              Tem certeza de que deseja cancelar este agendamento? O horário
              será liberado para outros alunos.
            </Text>

            <View style={styles.acoesModal}>
              <TouchableOpacity
                style={styles.botaoFecharModal}
                onPress={() => setAgendamentoCancelar(null)}
                disabled={cancelando}
              >
                <Text style={styles.textoFecharModal}>Não, voltar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.botaoConfirmarModal,
                  cancelando && { opacity: 0.6 },
                ]}
                onPress={confirmarCancelamento}
                disabled={cancelando}
              >
                <Text style={styles.textoConfirmarModal}>
                  {cancelando ? "Cancelando..." : "Sim, cancelar"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function CardAgendamento({
  agendamento,
  onDetalhes,
  onCancelar,
}: {
  agendamento: AgendamentoAluno;
  onDetalhes: () => void;
  onCancelar: () => void;
}) {
  const ativo = agendamento.status === "Agendado";

  const cancelado = ["Cancelado", "Cancelada"].includes(agendamento.status);

  const corStatus = ativo ? "#FF681D" : cancelado ? "#DC2626" : "#064F91";

  return (
    <View
      style={[styles.cardAgendamento, ativo && styles.cardAgendamentoAtivo]}
    >
      {/* CABEÇALHO DO CARD */}
      <View style={styles.cabecalhoCard}>
        <Ionicons name="calendar-outline" size={25} color={corStatus} />

        <Text style={styles.tituloCard}>
          {ativo ? "Próximo atendimento" : `Agendamento #${agendamento.id}`}
        </Text>

        <View style={styles.statusCard}>
          <Text style={[styles.textoStatus, { color: corStatus }]}>
            {agendamento.status}
          </Text>
        </View>
      </View>

      <View style={styles.divisoria} />

      <LinhaInformacao
        icone="calendar-outline"
        titulo="Data"
        valor={agendamento.data.split("-").reverse().join("/")}
      />

      <LinhaInformacao
        icone="time-outline"
        titulo="Horário"
        valor={agendamento.horario.slice(0, 5)}
      />

      <LinhaInformacao
        icone="school-outline"
        titulo="Programa(s)"
        valor={agendamento.nomes_programas?.join(" e ") || "Não informado"}
      />

      <LinhaInformacao
        icone="document-text-outline"
        titulo="Motivo"
        valor={agendamento.motivo}
      />
      {/* AÇÕES DO AGENDAMENTO */}
      <View style={styles.acoesCard}>
        <TouchableOpacity
          style={styles.botaoDetalhes}
          onPress={onDetalhes}
          activeOpacity={0.8}
        >
          <Ionicons name="eye-outline" size={17} color="#064F91" />

          <Text style={styles.textoBotaoDetalhes}>Ver detalhes</Text>
        </TouchableOpacity>

        {ativo && (
          <TouchableOpacity
            style={styles.botaoCancelar}
            onPress={onCancelar}
            activeOpacity={0.8}
          >
            <Ionicons name="close-circle-outline" size={17} color="#DC2626" />

            <Text style={styles.textoBotaoCancelar}>Cancelar</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

function LinhaInformacao({
  icone,
  titulo,
  valor,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  titulo: string;
  valor: string;
}) {
  return (
    <View style={styles.linhaInformacao}>
      <Ionicons name={icone} size={19} color="#064F91" />

      <View style={styles.textosInformacao}>
        <Text style={styles.labelInformacao}>{titulo}</Text>

        <Text style={styles.valorInformacao}>{valor}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  conteudo: {
    flexGrow: 1,
    paddingBottom: 30,
  },

  cabecalho: {
    backgroundColor: "#064F91",
    paddingTop: 30,
    paddingBottom: 32,
    paddingHorizontal: 24,
    position: "relative",
    overflow: "hidden",
  },

  faixaLaranja: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 8,
    backgroundColor: "#FF681D",
  },

  textoPrograma: {
    color: "#FF681D",
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 6,
  },

  titulo: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
    marginBottom: 7,
  },

  subtitulo: {
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 19,
  },

  iconeCabecalho: {
    position: "absolute",
    right: 12,
    top: 12,
    opacity: 0.35,
  },

  painel: {
    flex: 1,
    minHeight: 0,
    marginTop: -12,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 20,
  },

  cardInformativo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FD",
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 9,
    padding: 14,
    gap: 12,
    marginBottom: 18,
  },

  textosInformativos: {
    flex: 1,
  },

  tituloInformativo: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 5,
  },

  descricaoInformativa: {
    color: "#064F91",
    fontSize: 12,
    lineHeight: 18,
  },

  filtros: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18,
  },

  botaoFiltro: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  botaoFiltroAtivo: {
    backgroundColor: "#064F91",
  },

  textoFiltro: {
    color: "#064F91",
    fontSize: 12,
    fontWeight: "700",
  },

  textoFiltroAtivo: {
    color: "#FFFFFF",
  },

  cardAgendamento: {
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 10,
    backgroundColor: "#F8FBFE",
    padding: 10,
    marginBottom: 10,
  },

  cardAgendamentoAtivo: {
    backgroundColor: "#FFF5ED",
    borderColor: "#FFB58E",
  },

  cabecalhoCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  tituloCard: {
    flex: 1,
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
  },

  statusCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },

  textoStatus: {
    fontSize: 10,
    fontWeight: "800",
  },

  divisoria: {
    height: 1,
    backgroundColor: "#D1E0EE",
    marginVertical: 8,
  },

  linhaInformacao: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 6,
  },

  textosInformacao: {
    flex: 1,
  },

  labelInformacao: {
    color: "#064F91",
    fontSize: 12,
    fontWeight: "800",
  },

  valorInformacao: {
    color: "#5680A9",
    fontSize: 12,
    lineHeight: 16,
    marginTop: 1,
  },

  textoErro: {
    color: "#DC2626",
    textAlign: "center",
    fontSize: 13,
    marginVertical: 20,
  },

  listaVazia: {
    color: "#5680A9",
    textAlign: "center",
    fontSize: 13,
    marginVertical: 25,
  },

  acoesCard: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },

  botaoDetalhes: {
    flex: 1,
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
  },

  textoBotaoDetalhes: {
    color: "#064F91",
    fontSize: 12,
    fontWeight: "800",
  },

  botaoCancelar: {
    flex: 1,
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#DC2626",
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
  },

  textoBotaoCancelar: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "800",
  },

  fundoModal: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  cardModal: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
  },

  tituloModal: {
    color: "#064F91",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 14,
  },

  descricaoModal: {
    color: "#5680A9",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 12,
    marginBottom: 24,
  },

  acoesModal: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },

  botaoFecharModal: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  textoFecharModal: {
    color: "#064F91",
    fontSize: 12,
    fontWeight: "800",
  },

  botaoConfirmarModal: {
    flex: 1,
    height: 44,
    backgroundColor: "#FF681D",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  textoConfirmarModal: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  conteudoDetalhes: {
    width: "100%",
    backgroundColor: "#F8FBFE",
    borderWidth: 1,
    borderColor: "#D1E0EE",
    borderRadius: 9,
    padding: 14,
    marginTop: 20,
    marginBottom: 20,
  },

  botaoFecharDetalhes: {
    width: "100%",
    height: 44,
    backgroundColor: "#064F91",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  textoFecharDetalhes: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  acoesInferiores: {
    flexShrink: 0,
    paddingTop: 12,
    gap: 10,
    backgroundColor: "#FFFFFF",
  },

  avisoBloqueio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFF0E6",
    borderLeftWidth: 5,
    borderLeftColor: "#FF681D",
    borderRadius: 8,
    padding: 12,
  },

  textoAvisoBloqueio: {
    flex: 1,
    color: "#FF681D",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
  },

  botaoNovoAgendamento: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FF681D",
    borderRadius: 8,
  },

  botaoDesabilitado: {
    opacity: 0.5,
  },

  textoNovoAgendamento: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  botaoVoltar: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },

  textoBotaoVoltar: {
    color: "#064F91",
    fontSize: 14,
    fontWeight: "800",
  },

  avisoSucesso: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderRadius: 9,
    padding: 12,
    marginBottom: 14,
  },

  tituloSucesso: {
    color: "#16A34A",
    fontSize: 13,
    fontWeight: "800",
  },

  descricaoSucesso: {
    color: "#15803D",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },

  listaAgendamentos: {
    flex: 1,
    minHeight: 0,
  },

  conteudoLista: {
    paddingBottom: 8,
    paddingRight: 5,
  },

  linhaColunas: {
    flexDirection: "row",
    gap: 10,
  },

  colunaInformacao: {
    flex: 1,
  },
});
