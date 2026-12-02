import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  ScrollView,
  Platform,
} from "react-native";

import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  criarAgendamento,
  buscarHorariosDisponiveis,
  listarMeusAgendamentos,
  buscarDashboardAluno,
} from "../services/api";

import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

export default function AgendamentoScreen() {
  const HORARIOS_DISPONIVEIS = [
    "08:00",
    "09:00",
    "10:00",
    "11:00",
    "14:00",
    "15:00",
    "16:00",
    "17:00",
  ];
  const router = useRouter();
  const [mostrarHorarios, setMostrarHorarios] = useState(false);
  const [programasSelecionados, setProgramasSelecionados] = useState<string[]>(
    [],
  );
  const [dataSelecionada, setDataSelecionada] = useState<Date | null>(null);
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [horario, setHorario] = useState("");
  const [motivo, setMotivo] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [agendamentoBloqueado, setAgendamentoBloqueado] = useState(true);

  const [verificandoBloqueio, setVerificandoBloqueio] = useState(true);
  const [horariosLivres, setHorariosLivres] = useState<string[]>([]);
  const [buscandoHorarios, setBuscandoHorarios] = useState(false);
  const [erroHorarios, setErroHorarios] = useState("");
  const [atualizacaoHorarios, setAtualizacaoHorarios] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function verificarBloqueio() {
        try {
          setVerificandoBloqueio(true);

          const [agendamentos, dashboard] = await Promise.all([
            listarMeusAgendamentos(),
            buscarDashboardAluno(),
          ]);

          if (!ativo) return;

          setAgendamentoBloqueado(
            agendamentos.some((item) => item.status === "Agendado") ||
              dashboard.atendimentos_ativos > 0,
          );
        } catch {
          if (ativo) {
            setAgendamentoBloqueado(true);
          }
        } finally {
          if (ativo) {
            setVerificandoBloqueio(false);
          }
        }
      }

      verificarBloqueio();

      return () => {
        ativo = false;
      };
    }, []),
  );

  function formatarDataAPI(data: Date) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
  }

  const dataAPI = dataSelecionada ? formatarDataAPI(dataSelecionada) : "";

  useEffect(() => {
    let ativo = true;

    setHorario("");
    setHorariosLivres([]);
    setErroHorarios("");
    setMostrarHorarios(false);

    if (!dataAPI) {
      setBuscandoHorarios(false);
      return;
    }

    setBuscandoHorarios(true);

    buscarHorariosDisponiveis(dataAPI)
      .then((resultado) => {
        if (ativo) {
          setHorariosLivres(resultado.horarios_disponiveis);
        }
      })
      .catch((error) => {
        if (ativo) {
          setErroHorarios(
            error instanceof Error
              ? error.message
              : "Erro ao consultar horários.",
          );
        }
      })
      .finally(() => {
        if (ativo) {
          setBuscandoHorarios(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [dataAPI, atualizacaoHorarios]);

  function alternarPrograma(programa: string) {
    setProgramasSelecionados((anteriores) =>
      anteriores.includes(programa)
        ? anteriores.filter((item) => item !== programa)
        : [...anteriores, programa],
    );
  }

  async function agendar() {
    if (!dataSelecionada || !horario.trim() || !motivo.trim()) {
      Alert.alert("Atenção", "Preencha todos os campos.");
      return;
    }

    try {
      setCarregando(true);

      const novoAgendamento = await criarAgendamento({
        data: formatarDataAPI(dataSelecionada!),
        horario: horario.trim(),
        motivo: motivo.trim(),
      });

      router.replace({
        pathname: "/meus-agendamentos",
        params: {
          novoAgendamentoId: String(novoAgendamento.id),
        },
      });
    } catch (error) {
      const mensagem =
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o agendamento.";

      console.error("Erro ao agendar:", error);

      if (Platform.OS === "web") {
        window.alert(mensagem);
      } else {
        Alert.alert("Não foi possível agendar", mensagem);
      }

      setHorario("");
      setMostrarHorarios(false);
      setAtualizacaoHorarios((anterior) => anterior + 1);
    } finally {
      setCarregando(false);
    }
  }

  async function sair() {
    await AsyncStorage.removeItem("access");
    await AsyncStorage.removeItem("refresh");

    router.replace("/");
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.conteudoScroll}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.cabecalho}>
        <View style={styles.faixaLaranja} />

        <Text style={styles.textoPrograma}>PROUNI E FIES</Text>

        <Text style={styles.tituloCabecalho}>Novo agendamento</Text>

        <Text style={styles.subtituloCabecalho}>
          Escolha uma data, horário e{"\n"}
          informe o motivo do atendimento
        </Text>

        <Text style={styles.iconeCabecalho}>🎓</Text>
      </View>

      <View style={styles.areaFormulario}>
        <View style={styles.cardInformativo}>
          <Ionicons name="calendar-outline" size={26} color="#064F91" />

          <View style={styles.textosInformativos}>
            <Text style={styles.tituloInformativo}>
              Solicite seu atendimento
            </Text>

            <Text style={styles.descricaoInformativa}>
              Conforme os horários disponíveis do setor
            </Text>
          </View>
        </View>
        <Text style={styles.labelCampo}>
          Data <Text style={styles.asterisco}>*</Text>
        </Text>

        {Platform.OS === "web" ? (
          <View style={styles.campoData}>
            <Ionicons name="calendar-outline" size={22} color="#064F91" />

            <input
              type="date"
              aria-label="Selecione uma data"
              value={dataAPI}
              min={formatarDataAPI(new Date())}
              onChange={(event) => {
                const valor = event.target.value;

                if (!valor) {
                  setDataSelecionada(null);
                  return;
                }

                if (valor < formatarDataAPI(new Date())) {
                  return;
                }

                const [ano, mes, dia] = valor.split("-").map(Number);

                setDataSelecionada(new Date(ano, mes - 1, dia));
              }}
              style={{
                flex: 1,
                width: "100%",
                minWidth: 0,
                height: 44,
                border: "none",
                outline: "none",
                backgroundColor: "transparent",
                color: "#064F91",
                fontSize: 13,
                fontFamily: "inherit",
                cursor: "pointer",
              }}
            />
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={styles.campoData}
              onPress={() => setMostrarCalendario(true)}
            >
              <Ionicons name="calendar-outline" size={22} color="#064F91" />

              <Text
                style={[
                  styles.textoData,
                  dataSelecionada && styles.textoDataSelecionada,
                ]}
              >
                {dataSelecionada
                  ? dataSelecionada.toLocaleDateString("pt-BR")
                  : "Selecione uma data"}
              </Text>
            </TouchableOpacity>

            {mostrarCalendario && (
              <DateTimePicker
                value={dataSelecionada || new Date()}
                mode="date"
                display={Platform.OS === "android" ? "calendar" : "default"}
                minimumDate={new Date()}
                onChange={(_, data) => {
                  setMostrarCalendario(false);

                  if (data) {
                    setDataSelecionada(data);
                  }
                }}
              />
            )}
          </>
        )}

        <Text style={styles.labelCampo}>
          Horário <Text style={styles.asterisco}>*</Text>
        </Text>

        <TouchableOpacity
          style={styles.campoHorario}
          disabled={
            !dataSelecionada || buscandoHorarios || !!erroHorarios || carregando
          }
          onPress={() => setMostrarHorarios(!mostrarHorarios)}
        >
          <Ionicons name="time-outline" size={22} color="#064F91" />

          <Text
            style={[
              styles.textoHorario,
              horario ? styles.textoDataSelecionada : null,
            ]}
          >
            {horario || "Selecione um horário disponível"}
          </Text>

          <Ionicons
            name={mostrarHorarios ? "chevron-up" : "chevron-down"}
            size={20}
            color="#064F91"
          />
        </TouchableOpacity>

        {!dataSelecionada && (
          <Text style={styles.avisoHorario}>Selecione uma data primeiro.</Text>
        )}

        {buscandoHorarios && (
          <ActivityIndicator
            size="small"
            color="#064F91"
            style={{ marginBottom: 12 }}
          />
        )}

        {!!erroHorarios && (
          <Text style={styles.erroHorario}>{erroHorarios}</Text>
        )}

        {dataSelecionada &&
          !buscandoHorarios &&
          !erroHorarios &&
          horariosLivres.length === 0 && (
            <Text style={styles.avisoHorario}>
              Nenhum horário disponível para esta data.
            </Text>
          )}

        {mostrarHorarios &&
          !!dataSelecionada &&
          !buscandoHorarios &&
          !erroHorarios && (
            <View style={styles.listaHorarios}>
              {HORARIOS_DISPONIVEIS.map((item) => {
                const disponivel = horariosLivres.includes(item);

                return (
                  <TouchableOpacity
                    key={item}
                    disabled={!disponivel}
                    style={[
                      styles.itemHorario,
                      !disponivel && styles.itemHorarioOcupado,
                    ]}
                    onPress={() => {
                      setHorario(item);
                      setMostrarHorarios(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.textoItemHorario,
                        !disponivel && { color: "#9CA3AF" },
                      ]}
                    >
                      {item}
                    </Text>

                    <Text
                      style={{
                        fontSize: 12,
                        color: disponivel ? "#16A34A" : "#9CA3AF",
                      }}
                    >
                      {disponivel ? "Disponível" : "Ocupado"}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

        <Text style={styles.labelCampo}>
          Motivo do atendimento <Text style={styles.asterisco}>*</Text>
        </Text>

        <View style={styles.campoMotivo}>
          <Ionicons
            name="document-text-outline"
            size={22}
            color="#064F91"
            style={{ marginTop: 2 }}
          />

          <TextInput
            style={styles.inputTextoMotivo}
            placeholder="Descreva brevemente o motivo do atendimento..."
            placeholderTextColor="#8BA5BD"
            value={motivo}
            onChangeText={setMotivo}
            multiline
            maxLength={255}
            textAlignVertical="top"
          />
        </View>

        <Text style={styles.contadorCaracteres}>
          {motivo.length}/255 caracteres
        </Text>

        <Text style={styles.labelCampo}>
          Programa(s) <Text style={styles.asterisco}>*</Text>
        </Text>

        <View style={styles.programasContainer}>
          {[
            {
              nome: "PROUNI",
              descricao: "Programa Universidade para Todos",
            },
            {
              nome: "FIES",
              descricao: "Fundo de Financiamento Estudantil",
            },
          ].map((programa) => {
            const selecionado = programasSelecionados.includes(programa.nome);

            return (
              <TouchableOpacity
                key={programa.nome}
                style={[
                  styles.cardPrograma,
                  selecionado && styles.cardProgramaSelecionado,
                ]}
                onPress={() => alternarPrograma(programa.nome)}
                activeOpacity={0.8}
              >
                <View style={styles.programaCabecalho}>
                  <Ionicons
                    name={selecionado ? "checkbox" : "square-outline"}
                    size={23}
                    color="#064F91"
                  />

                  <Text style={styles.nomePrograma}>{programa.nome}</Text>
                </View>

                <Text style={styles.descricaoPrograma}>
                  {programa.descricao}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.avisoAgendamento}>
          <Ionicons name="alert-circle" size={24} color="#FF681D" />

          <Text style={styles.textoAvisoAgendamento}>
            Só é possível realizar um novo agendamento quando não houver
            atendimento ativo.
          </Text>
        </View>

        <View style={styles.acoesAgendamento}>
          <TouchableOpacity
            style={styles.botaoVoltar}
            onPress={() => router.dismissTo("/dashboard")}
            disabled={carregando}
          >
            <Text style={styles.textoBotaoVoltar}>Voltar</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.botaoConfirmar,
              (carregando || agendamentoBloqueado || verificandoBloqueio) && {
                opacity: 0.5,
              },
            ]}
            onPress={agendar}
            disabled={carregando || agendamentoBloqueado || verificandoBloqueio}
          >
            <Text style={styles.textoBotaoConfirmar}>
              {carregando ? "Agendando..." : "Confirmar agendamento"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },

  titulo: {
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 8,
  },

  subtitulo: {
    fontSize: 16,
    marginBottom: 24,
    color: "#555555",
  },

  input: {
    borderWidth: 1,
    borderColor: "#CCCCCC",
    borderRadius: 8,
    padding: 14,
    marginBottom: 14,
    fontSize: 16,
  },

  inputMotivo: {
    minHeight: 100,
    textAlignVertical: "top",
  },

  botao: {
    backgroundColor: "#0B5598",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },

  textoBotao: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  botaoSair: {
    padding: 16,
    alignItems: "center",
    marginTop: 12,
  },

  textoSair: {
    color: "#DC2626",
    fontSize: 16,
    fontWeight: "600",
  },

  labelHorario: {
    fontSize: 14,
    fontWeight: "700",
    color: "#064F91",
    marginBottom: 10,
  },

  horariosContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 18,
  },

  horarioOpcao: {
    width: "22%",
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },

  horarioSelecionado: {
    backgroundColor: "#FF681D",
    borderColor: "#FF681D",
  },

  horarioTexto: {
    fontSize: 13,
    fontWeight: "600",
    color: "#064F91",
  },

  horarioTextoSelecionado: {
    color: "#FFFFFF",
  },

  conteudoScroll: {
    flexGrow: 1,
    paddingBottom: 30,
  },

  cabecalho: {
    backgroundColor: "#064F91",
    paddingTop: 30,
    paddingBottom: 26,
    paddingHorizontal: 22,
    position: "relative",
    overflow: "hidden",
  },

  faixaLaranja: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 7,
    backgroundColor: "#FF681D",
  },

  textoPrograma: {
    color: "#FF681D",
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 5,
  },

  tituloCabecalho: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "900",
    marginBottom: 6,
  },

  subtituloCabecalho: {
    color: "#FFFFFF",
    fontSize: 12,
    lineHeight: 20,
  },

  iconeCabecalho: {
    position: "absolute",
    right: 10,
    top: 12,
    fontSize: 80,
    opacity: 0.15,
  },

  areaFormulario: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },

  cardInformativo: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FD",
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 9,
    padding: 14,
    marginBottom: 14,
    gap: 12,
  },

  textosInformativos: {
    flex: 1,
    gap: 5,
  },

  tituloInformativo: {
    fontSize: 13,
    fontWeight: "800",
    color: "#064F91",
  },

  descricaoInformativa: {
    fontSize: 12,
    color: "#064F91",
    lineHeight: 18,
  },

  labelCampo: {
    fontSize: 13,
    fontWeight: "800",
    color: "#064F91",
    marginBottom: 6,
  },

  asterisco: {
    color: "#DC2626",
  },

  campoData: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 7,
    paddingHorizontal: 12,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
  },

  textoData: {
    color: "#5680A9",
    fontSize: 13,
    flex: 1,
  },

  textoDataSelecionada: {
    color: "#064F91",
    fontWeight: "600",
  },

  campoHorario: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 7,
    paddingHorizontal: 12,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
  },

  textoHorario: {
    flex: 1,
    color: "#5680A9",
    fontSize: 13,
  },

  listaHorarios: {
    borderWidth: 1,
    borderColor: "#B9CEE2",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    marginTop: -8,
    marginBottom: 14,
    overflow: "hidden",
  },

  itemHorario: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#E5EDF5",
  },

  itemHorarioOcupado: {
    backgroundColor: "#F1F5F9",
  },

  textoItemHorario: {
    color: "#064F91",
    fontSize: 14,
    fontWeight: "600",
  },

  avisoHorario: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 12,
  },

  erroHorario: {
    fontSize: 12,
    color: "#DC2626",
    marginBottom: 12,
  },

  campoMotivo: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 115,
  },

  inputTextoMotivo: {
    flex: 1,
    minHeight: 90,
    fontSize: 13,
    color: "#064F91",
    lineHeight: 20,
    padding: 0,
  },

  contadorCaracteres: {
    fontSize: 11,
    color: "#7895B0",
    textAlign: "right",
    marginTop: 5,
    marginBottom: 18,
  },

  programasContainer: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 18,
  },

  cardPrograma: {
    flex: 1,
    minHeight: 95,
    padding: 10,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },

  cardProgramaSelecionado: {
    borderColor: "#064F91",
    backgroundColor: "#F7FBFF",
  },

  programaCabecalho: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },

  nomePrograma: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
  },

  descricaoPrograma: {
    color: "#064F91",
    fontSize: 11,
    lineHeight: 17,
  },

  avisoAgendamento: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#FFF0E6",
    borderLeftWidth: 5,
    borderLeftColor: "#FF681D",
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },

  textoAvisoAgendamento: {
    flex: 1,
    color: "#FF681D",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
  },

  acoesAgendamento: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },

  botaoVoltar: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },

  textoBotaoVoltar: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
  },

  botaoConfirmar: {
    flex: 1.3,
    height: 46,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FF681D",
  },

  textoBotaoConfirmar: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center",
  },
});
