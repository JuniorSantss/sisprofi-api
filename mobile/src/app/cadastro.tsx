import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { cadastrarAluno } from "../services/api";
import { useState } from "react";

export default function CadastroScreen() {
  const router = useRouter();

  const programas = [
    { id: 1, nome: "PROUNI" },
    { id: 2, nome: "FIES" },
  ];
  const [cpf, setCpf] = useState("");
  const [nome, setNome] = useState("");
  const [contato, setContato] = useState("");
  const [curso, setCurso] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [programasSelecionados, setProgramasSelecionados] = useState<number[]>(
    [],
  );

  const [carregando, setCarregando] = useState(false);

  function alternarPrograma(id: number) {
    setProgramasSelecionados((anteriores) =>
      anteriores.includes(id)
        ? anteriores.filter((item) => item !== id)
        : [...anteriores, id],
    );
  }

  async function cadastrar() {
    if (
      !cpf.trim() ||
      !nome.trim() ||
      !contato.trim() ||
      !curso.trim() ||
      !username.trim() ||
      !password.trim() ||
      programasSelecionados.length === 0
    ) {
      Alert.alert("Atenção", "Preencha todos os campos.");
      return;
    }

    try {
      setCarregando(true);

      await cadastrarAluno({
        cpf_aluno: cpf.trim(),
        nome: nome.trim(),
        contato: contato.trim(),
        curso: curso.trim(),

        programas: programasSelecionados,

        username: username.trim(),
        password,
      });

      await AsyncStorage.setItem(
        "cadastro_concluido",
        JSON.stringify({
          cpf: cpf.trim(),
          nome: nome.trim(),
          contato: contato.trim(),
          curso: curso.trim(),
          programa: programas
            .filter((item) => programasSelecionados.includes(item.id))
            .map((item) => item.nome)
            .join(", "),
        }),
      );

      router.replace("/cadastro-concluido");
    } catch (error) {
      Alert.alert(
        "Erro",
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o cadastro.",
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* CABEÇALHO */}
      <View style={styles.cabecalho}>
        <View style={styles.faixaLaranja} />

        <Ionicons
          name="school-outline"
          size={110}
          color="#0B5598"
          style={styles.iconeCabecalho}
        />

        <Text style={styles.marca}>PROUNI E FIES</Text>

        <Text style={styles.titulo}>Cadastro do{"\n"}aluno</Text>

        <Text style={styles.subtitulo}>Sistema de atendimento acadêmico</Text>
      </View>

      {/* CONTEÚDO */}
      <View style={styles.conteudo}>
        <Text style={styles.tituloCadastro}>Criar cadastro</Text>

        <Text style={styles.descricao}>
          Informe seus dados para acessar o SisProfi.
        </Text>

        {/* CPF */}
        <Text style={styles.label}>CPF</Text>

        <View style={styles.campo}>
          <Ionicons name="card-outline" size={22} color="#9BBBD8" />

          <TextInput
            style={styles.input}
            placeholder="Informe seu CPF"
            placeholderTextColor="#9BBBD8"
            value={cpf}
            onChangeText={setCpf}
            keyboardType="numeric"
            maxLength={11}
          />
        </View>

        {/* NOME */}
        <Text style={styles.label}>Nome completo</Text>

        <View style={styles.campo}>
          <Ionicons name="person-outline" size={22} color="#9BBBD8" />

          <TextInput
            style={styles.input}
            placeholder="Informe seu nome"
            placeholderTextColor="#9BBBD8"
            value={nome}
            onChangeText={setNome}
          />
        </View>

        {/* CONTATO */}
        <Text style={styles.label}>Contato</Text>

        <View style={styles.campo}>
          <Ionicons name="call-outline" size={22} color="#9BBBD8" />

          <TextInput
            style={styles.input}
            placeholder="Informe seu telefone"
            placeholderTextColor="#9BBBD8"
            value={contato}
            onChangeText={setContato}
            keyboardType="phone-pad"
          />
        </View>

        {/* CURSO */}
        <Text style={styles.label}>Curso</Text>

        <View style={styles.campo}>
          <Ionicons name="school-outline" size={22} color="#9BBBD8" />

          <TextInput
            style={styles.input}
            placeholder="Informe seu curso"
            placeholderTextColor="#9BBBD8"
            value={curso}
            onChangeText={setCurso}
          />
        </View>

        {/* PROGRAMAS */}
        <Text style={styles.label}>Programa(s)</Text>

        <View style={styles.programas}>
          {programas.map((programa) => (
            <TouchableOpacity
              key={programa.id}
              style={[
                styles.botaoPrograma,
                programasSelecionados.includes(programa.id) &&
                  styles.botaoProgramaSelecionado,
              ]}
              onPress={() => alternarPrograma(programa.id)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={
                  programasSelecionados.includes(programa.id)
                    ? "checkbox-outline"
                    : "square-outline"
                }
                size={20}
                color={
                  programasSelecionados.includes(programa.id)
                    ? "#FFFFFF"
                    : "#064F91"
                }
              />

              <Text
                style={[
                  styles.textoPrograma,
                  programasSelecionados.includes(programa.id) &&
                    styles.textoProgramaSelecionado,
                ]}
              >
                {programa.nome}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* USUÁRIO */}
        <Text style={styles.label}>Usuário</Text>

        <View style={styles.campo}>
          <Ionicons name="person-circle-outline" size={22} color="#9BBBD8" />

          <TextInput
            style={styles.input}
            placeholder="Crie seu usuário"
            placeholderTextColor="#9BBBD8"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* SENHA */}
        <Text style={styles.label}>Senha</Text>

        <View style={styles.campo}>
          <Ionicons name="lock-closed-outline" size={22} color="#9BBBD8" />

          <TextInput
            style={styles.input}
            placeholder="Crie sua senha"
            placeholderTextColor="#9BBBD8"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        {/* BOTÃO CADASTRAR */}
        <TouchableOpacity
          style={[styles.botao, carregando && { opacity: 0.6 }]}
          onPress={cadastrar}
          disabled={carregando}
          activeOpacity={0.8}
        >
          <Text style={styles.textoBotao}>
            {carregando ? "Criando cadastro..." : "Cadastrar"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.replace("/")}>
          <Text style={styles.voltar}>
            Já possui uma conta?{" "}
            <Text style={styles.linkLogin}>Faça login</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#FFFFFF",
  },

  cabecalho: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#064F91",
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 35,
  },

  faixaLaranja: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 10,
    backgroundColor: "#FF681D",
  },

  iconeCabecalho: {
    position: "absolute",
    right: 15,
    top: 20,
    opacity: 0.9,
  },

  marca: {
    color: "#FF681D",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 10,
  },

  titulo: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  subtitulo: {
    fontSize: 12,
    color: "#FFFFFF",
    marginTop: 12,
  },

  conteudo: {
    flex: 1,
    marginTop: -12,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 24,
  },

  tituloCadastro: {
    fontSize: 24,
    fontWeight: "900",
    color: "#064F91",
    textAlign: "center",
  },

  descricao: {
    fontSize: 13,
    color: "#064F91",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 24,
  },

  label: {
    fontSize: 13,
    fontWeight: "700",
    color: "#064F91",
    marginBottom: 6,
  },

  campo: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#2E71B8",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 14,
  },

  input: {
    flex: 1,
    fontSize: 14,
    color: "#064F91",
    paddingVertical: 0,
    paddingHorizontal: 0,
  },

  programas: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },

  botaoPrograma: {
    flex: 1,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#2E71B8",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
  },

  botaoProgramaSelecionado: {
    backgroundColor: "#064F91",
    borderColor: "#064F91",
  },

  textoPrograma: {
    fontSize: 14,
    fontWeight: "700",
    color: "#064F91",
  },

  textoProgramaSelecionado: {
    color: "#FFFFFF",
  },

  botao: {
    height: 50,
    backgroundColor: "#FF681D",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },

  textoBotao: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },

  voltar: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 13,
    color: "#064F91",
  },

  linkLogin: {
    color: "#FF681D",
    fontWeight: "800",
  },
});
