import { Ionicons } from "@expo/vector-icons";
import { useCallback, useState } from "react";
import { useRouter, useFocusEffect } from "expo-router";

import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  listarMinhasPendencias,
  buscarDashboardAluno,
  listarMeusAgendamentos,
  type PendenciaAluno,
} from "../services/api";

export default function MinhasPendenciasScreen() {
  const router = useRouter();

  const [pendencias, setPendencias] = useState<PendenciaAluno[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [bloqueado, setBloqueado] = useState(true);

  const [filtro, setFiltro] = useState<"Todas" | "Ativas" | "Resolvidas">(
    "Todas",
  );

  const [detalhes, setDetalhes] = useState<PendenciaAluno | null>(null);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregarDados() {
        try {
          setCarregando(true);
          setErro("");

          const [dados, dashboard, agendamentos] = await Promise.all([
            listarMinhasPendencias(),
            buscarDashboardAluno(),
            listarMeusAgendamentos(),
          ]);

          if (!ativo) return;

          setPendencias(dados);

          setBloqueado(
            dashboard.atendimentos_ativos > 0 ||
              dados.some((item) => item.status === "Aberta") ||
              agendamentos.some((item) => item.status === "Agendado"),
          );
        } catch (error) {
          if (!ativo) return;

          setBloqueado(true);

          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar as pendências.",
          );
        } finally {
          if (ativo) setCarregando(false);
        }
      }

      carregarDados();

      return () => {
        ativo = false;
      };
    }, []),
  );

  const possuiPendenciasAtivas = pendencias.some(
    (item) => item.status === "Aberta",
  );

  const pendenciasFiltradas = pendencias.filter((item) => {
    if (filtro === "Ativas") {
      return item.status === "Aberta";
    }

    if (filtro === "Resolvidas") {
      return item.status !== "Aberta";
    }

    return true;
  });

  return (
    <View style={styles.container}>
      {/* CABEÇALHO */}
      <View style={styles.cabecalho}>
        <View style={styles.faixaLaranja} />

        <Text style={styles.textoPrograma}>PROUNI E FIES</Text>

        <Text style={styles.titulo}>Minhas pendências</Text>

        <Text style={styles.subtitulo}>
          Consulte e acompanhe suas{"\n"}
          pendências de atendimento
        </Text>

        <Ionicons
          name="school-outline"
          size={90}
          color="#1664A5"
          style={styles.iconeCabecalho}
        />
      </View>

      <View style={styles.painel}>
        {/* CARD INFORMATIVO */}
        <View style={styles.cardInformativo}>
          <Ionicons
            name="information-circle-outline"
            size={26}
            color="#064F91"
          />

          <View style={{ flex: 1 }}>
            <Text style={styles.tituloInformativo}>
              Acompanhe suas pendências
            </Text>

            <Text style={styles.descricaoInformativa}>
              Regularize suas pendências para dar continuidade ao atendimento.
            </Text>
          </View>
        </View>

        {/* FILTROS */}
        <View style={styles.filtros}>
          {(["Todas", "Ativas", "Resolvidas"] as const).map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.botaoFiltro,
                filtro === item && styles.botaoFiltroAtivo,
              ]}
              onPress={() => setFiltro(item)}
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

        {/* LISTAGEM COM ROLAGEM */}
        <ScrollView
          style={styles.listaPendencias}
          contentContainerStyle={styles.conteudoLista}
          showsVerticalScrollIndicator={true}
        >
          {carregando ? (
            <ActivityIndicator size="large" color="#064F91" />
          ) : erro ? (
            <Text style={styles.textoErro}>{erro}</Text>
          ) : pendenciasFiltradas.length === 0 ? (
            <View style={styles.listaVazia}>
              <Ionicons name="clipboard-outline" size={45} color="#9BBBD8" />

              <Text style={styles.textoListaVazia}>
                Nenhuma pendência encontrada.
              </Text>
            </View>
          ) : (
            pendenciasFiltradas.map((item) => (
              <CardPendencia
                key={item.id}
                pendencia={item}
                onDetalhes={() => setDetalhes(item)}
              />
            ))
          )}
        </ScrollView>

        {/* BOTÕES INFERIORES FIXOS */}
        <View style={styles.acoesInferiores}>
          {!carregando && !erro && bloqueado && (
            <View style={styles.avisoBloqueio}>
              <Ionicons name="alert-circle-outline" size={24} color="#FF681D" />

              <Text style={styles.textoAvisoBloqueio}>
                {possuiPendenciasAtivas
                  ? "Regularize suas pendências antes de realizar um novo agendamento."
                  : "Finalize seu agendamento ou atendimento atual antes de realizar um novo."}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.botaoNovoAgendamento,
              (bloqueado || carregando || !!erro) && {
                opacity: 0.5,
              },
            ]}
            disabled={bloqueado || carregando || !!erro}
            onPress={() => router.push("/agendamento")}
          >
            <Ionicons name="calendar-outline" size={21} color="#FFFFFF" />

            <Text style={styles.textoNovoAgendamento}>Novo agendamento</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.botaoVoltar}
            onPress={() => router.dismissTo("/dashboard")}
          >
            <Ionicons name="arrow-back-outline" size={20} color="#064F91" />

            <Text style={styles.textoBotaoVoltar}>Voltar</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* MODAL DE DETALHES */}
      <Modal
        visible={detalhes !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDetalhes(null)}
      >
        <View style={styles.fundoModal}>
          <View style={styles.cardModal}>
            <Ionicons name="document-text-outline" size={45} color="#064F91" />

            <Text style={styles.tituloModal}>Detalhes da pendência</Text>

            {detalhes && (
              <ScrollView style={styles.conteudoDetalhes}>
                <LinhaInformacao
                  icone="clipboard-outline"
                  titulo="Atendimento"
                  valor={`#${detalhes.atendimento}`}
                />

                <LinhaInformacao
                  icone="school-outline"
                  titulo="Programa(s)"
                  valor={
                    detalhes.nomes_programas?.join(" e ") || "Não informado"
                  }
                />

                <LinhaInformacao
                  icone="calendar-outline"
                  titulo="Data de registro"
                  valor={detalhes.data_criacao.split("-").reverse().join("/")}
                />

                <LinhaInformacao
                  icone="information-circle-outline"
                  titulo="Status da pendência"
                  valor={detalhes.status}
                />

                <LinhaInformacao
                  icone="clipboard-outline"
                  titulo="Status do atendimento"
                  valor={detalhes.status_atendimento}
                />

                <LinhaInformacao
                  icone="document-text-outline"
                  titulo="Descrição"
                  valor={detalhes.descricao}
                />
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.botaoFecharModal}
              onPress={() => setDetalhes(null)}
            >
              <Text style={styles.textoFecharModal}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

/* COMPONENTE DO CARD */
function CardPendencia({
  pendencia,
  onDetalhes,
}: {
  pendencia: PendenciaAluno;
  onDetalhes: () => void;
}) {
  const ativa = pendencia.status === "Aberta";

  return (
    <View style={[styles.cardPendencia, ativa && styles.cardPendenciaAtiva]}>
      <View style={styles.cabecalhoCard}>
        <Ionicons
          name={ativa ? "alert-circle-outline" : "checkmark-circle-outline"}
          size={24}
          color={ativa ? "#FF681D" : "#16A34A"}
        />

        <Text style={styles.tituloCard}>Pendência #{pendencia.id}</Text>

        <View style={styles.statusCard}>
          <Text
            style={[
              styles.textoStatus,
              { color: ativa ? "#DC2626" : "#16A34A" },
            ]}
          >
            {pendencia.status}
          </Text>
        </View>
      </View>

      <View style={styles.divisoria} />

      {/* INFORMAÇÕES EM DUAS COLUNAS */}
      <View style={styles.linhaColunas}>
        <View style={styles.colunaInformacao}>
          <LinhaInformacao
            icone="clipboard-outline"
            titulo="Atendimento"
            valor={`#${pendencia.atendimento}`}
          />
        </View>

        <View style={styles.colunaInformacao}>
          <LinhaInformacao
            icone="calendar-outline"
            titulo="Data de registro"
            valor={pendencia.data_criacao.split("-").reverse().join("/")}
          />
        </View>
      </View>

      <LinhaInformacao
        icone="school-outline"
        titulo="Programa(s)"
        valor={pendencia.nomes_programas?.join(" e ") || "Não informado"}
      />

      <LinhaInformacao
        icone="document-text-outline"
        titulo="Descrição"
        valor={pendencia.descricao}
      />

      <TouchableOpacity style={styles.botaoDetalhes} onPress={onDetalhes}>
        <Ionicons name="eye-outline" size={17} color="#064F91" />

        <Text style={styles.textoBotaoDetalhes}>Ver detalhes</Text>
      </TouchableOpacity>
    </View>
  );
}

/* COMPONENTE DE INFORMAÇÕES */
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

      <View style={{ flex: 1 }}>
        <Text style={styles.labelInformacao}>{titulo}</Text>

        <Text style={styles.valorInformacao}>{valor}</Text>
      </View>
    </View>
  );
}

/* ESTILOS */
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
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
    padding: 12,
    gap: 10,
    marginBottom: 14,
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
    marginBottom: 14,
  },

  botaoFiltro: {
    flex: 1,
    height: 38,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 7,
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

  listaPendencias: {
    flex: 1,
    minHeight: 0,
  },

  conteudoLista: {
    paddingBottom: 8,
    paddingRight: 5,
  },

  cardPendencia: {
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 10,
    backgroundColor: "#F8FBFE",
    padding: 10,
    marginBottom: 10,
  },

  cardPendenciaAtiva: {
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
    fontSize: 11,
    fontWeight: "800",
  },

  divisoria: {
    height: 1,
    backgroundColor: "#D1E0EE",
    marginVertical: 8,
  },

  linhaColunas: {
    flexDirection: "row",
    gap: 10,
  },

  colunaInformacao: {
    flex: 1,
  },

  linhaInformacao: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 6,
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

  botaoDetalhes: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    marginTop: 6,
  },

  textoBotaoDetalhes: {
    color: "#064F91",
    fontSize: 12,
    fontWeight: "800",
  },

  listaVazia: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    gap: 12,
  },

  textoListaVazia: {
    color: "#5680A9",
    fontSize: 13,
    textAlign: "center",
  },

  textoErro: {
    color: "#DC2626",
    fontSize: 13,
    textAlign: "center",
    marginVertical: 20,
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
    maxHeight: "85%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
  },

  tituloModal: {
    color: "#064F91",
    fontSize: 20,
    fontWeight: "900",
    textAlign: "center",
    marginTop: 12,
  },

  conteudoDetalhes: {
    width: "100%",
    backgroundColor: "#F8FBFE",
    borderWidth: 1,
    borderColor: "#D1E0EE",
    borderRadius: 9,
    padding: 14,
    marginVertical: 20,
    flexGrow: 0,
  },

  botaoFecharModal: {
    width: "100%",
    height: 44,
    backgroundColor: "#064F91",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  textoFecharModal: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
