import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
} from "react-native";

import {
  buscarMeuPerfil,
  atualizarMeuPerfil,
  confirmarPerfilAluno,
  type PerfilAluno,
} from "../services/api";

import { useRouter } from "expo-router";

export default function PerfilScreen() {
  const router = useRouter();
  const [salvando, setSalvando] = useState(false);
  const [aluno, setAluno] = useState<PerfilAluno | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [editando, setEditando] = useState(false);

  const [nome, setNome] = useState("");
  const [contato, setContato] = useState("");
  const [curso, setCurso] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil() {
      try {
        const dados = await buscarMeuPerfil();

        if (ativo) {
          setAluno(dados);
          setNome(dados.nome);
          setContato(dados.contato);
          setCurso(dados.curso);
        }
      } catch (error) {
        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar o perfil.",
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarPerfil();

    return () => {
      ativo = false;
    };
  }, []);

  async function salvarPerfil() {
    if (!aluno || salvando) return;

    if (!nome.trim() || !contato.trim() || !curso.trim()) {
      Alert.alert("Atenção", "Preencha todos os campos.");
      return;
    }

    try {
      setSalvando(true);

      let dadosAtualizados = await atualizarMeuPerfil({
        nome: nome.trim(),
        contato: contato.trim(),
        curso: curso.trim(),
      });

      if (aluno.primeiro_acesso) {
        dadosAtualizados = await confirmarPerfilAluno();
      }

      setAluno(dadosAtualizados);
      setNome(dadosAtualizados.nome);
      setContato(dadosAtualizados.contato);
      setCurso(dadosAtualizados.curso);
      setEditando(false);

      if (aluno.primeiro_acesso) {
        router.replace("/dashboard");
      } else {
        Alert.alert("Sucesso", "Dados atualizados com sucesso.");
      }
    } catch (error) {
      Alert.alert(
        "Erro",
        error instanceof Error
          ? error.message
          : "Não foi possível salvar os dados.",
      );
    } finally {
      setSalvando(false);
    }
  }

  function formatarCPF(cpf: string) {
    const numeros = cpf.replace(/\D/g, "");

    if (numeros.length !== 11) return cpf;

    return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }

  const programas = aluno?.nomes_programas ?? [];

  const possuiProuni = programas.some((nome) => {
    const texto = nome.toLowerCase();
    return (
      texto.includes("prouni") || texto.includes("universidade para todos")
    );
  });

  const possuiFies = programas.some((nome) => {
    const texto = nome.toLowerCase();
    return texto.includes("fies") || texto.includes("financiamento estudantil");
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.conteudo}
    >
      <View style={styles.cabecalho}>
        <View style={styles.faixaLaranja} />

        <Text style={styles.textoPrograma}>PROUNI E FIES</Text>

        <Text style={styles.titulo}>Meu perfil</Text>

        <Text style={styles.subtitulo}>
          Consulte e mantenha seus{"\n"}
          dados atualizados
        </Text>

        <Ionicons
          name="school-outline"
          size={90}
          color="#1664A5"
          style={styles.iconeCabecalho}
        />
      </View>

      <View style={styles.formulario}>
        {carregando ? (
          <ActivityIndicator size="large" color="#064F91" />
        ) : erro ? (
          <Text style={styles.textoErro}>{erro}</Text>
        ) : aluno ? (
          <>
            <View style={styles.linhaBotoes}>
              {aluno && !aluno.primeiro_acesso && (
                <TouchableOpacity
                  style={styles.miniBotaoVoltar}
                  onPress={() => router.dismissTo("/dashboard")}
                  disabled={salvando || editando}
                >
                  <Ionicons
                    name="arrow-back-outline"
                    size={19}
                    color="#064F91"
                  />

                  <Text style={styles.textoMiniVoltar}>Voltar</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.botaoEditar}
                onPress={() => setEditando(true)}
                disabled={editando}
              >
                <Ionicons name="create-outline" size={19} color="#064F91" />

                <Text style={styles.textoBotaoEditar}>
                  {editando ? "Editando dados" : "Editar dados"}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.label}>CPF</Text>

            <View style={[styles.campo, styles.campoBloqueado]}>
              <Ionicons name="person-outline" size={21} color="#9BBBD8" />

              <Text style={styles.textoBloqueado}>
                {formatarCPF(aluno.cpf_aluno)}
              </Text>
            </View>

            <View style={styles.avisoCPF}>
              <Ionicons name="information-circle" size={19} color="#477EAF" />

              <Text style={styles.textoAviso}>
                O CPF não pode ser alterado, pois é seu identificador único no
                sistema.
              </Text>
            </View>

            <Text style={styles.label}>Nome completo</Text>

            <View style={styles.campo}>
              <Ionicons name="person-outline" size={21} color="#9BBBD8" />
              <TextInput
                style={styles.textoCampo}
                value={nome}
                onChangeText={setNome}
                editable={editando}
              />
            </View>

            <Text style={styles.label}>Contato</Text>

            <View style={styles.campo}>
              <Ionicons name="call-outline" size={21} color="#9BBBD8" />

              <TextInput
                style={styles.textoCampo}
                value={contato}
                onChangeText={setContato}
                editable={editando}
                keyboardType="phone-pad"
              />
            </View>

            <Text style={styles.label}>Curso</Text>

            <View style={styles.campo}>
              <Ionicons name="school-outline" size={21} color="#9BBBD8" />

              <TextInput
                style={styles.textoCampo}
                value={curso}
                onChangeText={setCurso}
                editable={editando}
              />
            </View>

            <Text style={styles.label}>Programa(s)</Text>

            <View style={styles.programasContainer}>
              <View style={styles.cardPrograma}>
                <Ionicons
                  name={possuiProuni ? "checkbox" : "square-outline"}
                  size={22}
                  color="#064F91"
                />
                <Text style={styles.nomePrograma}>PROUNI</Text>
              </View>

              <View style={styles.cardPrograma}>
                <Ionicons
                  name={possuiFies ? "checkbox" : "square-outline"}
                  size={22}
                  color="#064F91"
                />
                <Text style={styles.nomePrograma}>FIES</Text>
              </View>
            </View>
          </>
        ) : null}
      </View>

      {aluno && (editando || aluno.primeiro_acesso) && (
        <TouchableOpacity
          style={[styles.botaoSalvar, salvando && { opacity: 0.6 }]}
          onPress={salvarPerfil}
          disabled={salvando}
          activeOpacity={0.8}
        >
          <Text style={styles.textoBotaoSalvar}>
            {salvando
              ? "Salvando..."
              : aluno.primeiro_acesso
                ? "Confirmar dados e continuar"
                : "Salvar alterações"}
          </Text>
        </TouchableOpacity>
      )}

      {aluno && editando && (
        <TouchableOpacity
          style={styles.botaoCancelar}
          disabled={salvando}
          onPress={() => {
            setNome(aluno.nome);
            setContato(aluno.contato);
            setCurso(aluno.curso);
            setEditando(false);
          }}
        >
          <Text style={styles.textoBotaoCancelar}>Cancelar edição</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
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
    fontSize: 27,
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

  formulario: {
    marginTop: -5,
    marginHorizontal: 12,
    borderWidth: 1,
    borderColor: "#D1E0EE",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    padding: 14,
    paddingTop: 20,
    minHeight: 380,
  },

  label: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 6,
    marginTop: 10,
  },

  campo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 47,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },

  campoBloqueado: {
    backgroundColor: "#E5E7EB",
  },

  textoCampo: {
    color: "#5680A9",
    fontSize: 13,
    flex: 1,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },

  textoBloqueado: {
    color: "#5680A9",
    fontSize: 13,
  },

  avisoCPF: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    marginTop: 5,
    marginBottom: 5,
    borderWidth: 1,
    borderColor: "#9BBBD8",
    borderRadius: 8,
  },

  textoAviso: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: "#477EAF",
  },

  programasContainer: {
    flexDirection: "row",
    gap: 14,
    marginTop: 4,
  },

  cardPrograma: {
    flex: 1,
    minHeight: 47,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },

  nomePrograma: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
  },

  textoErro: {
    color: "#DC2626",
    fontSize: 14,
    textAlign: "center",
    marginTop: 20,
  },

  linhaBotoes: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  botaoEditar: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 40,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 8,
    paddingHorizontal: 15,
  },

  textoBotaoEditar: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
  },

  botaoSalvar: {
    height: 50,
    backgroundColor: "#FF681D",
    borderRadius: 8,
    marginHorizontal: 12,
    marginTop: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  textoBotaoSalvar: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  botaoCancelar: {
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 20,
  },

  textoBotaoCancelar: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
  },

  miniBotaoVoltar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 40,
    borderWidth: 1,
    borderColor: "#064F91",
    borderRadius: 8,
    paddingHorizontal: 15,
  },

  textoMiniVoltar: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
  },
});
