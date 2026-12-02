import AsyncStorage from "@react-native-async-storage/async-storage";

import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
} from "react-native";

import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { loginAluno, buscarMeuPerfil } from "../services/api";

export default function LoginScreen() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar() {
    if (!username.trim() || !password.trim()) {
      Alert.alert("Atenção", "Informe usuário e senha.");
      return;
    }

    setErro("");

    try {
      setCarregando(true);

      const dados = await loginAluno(username.trim(), password);

      await AsyncStorage.setItem("access", dados.access);
      await AsyncStorage.setItem("refresh", dados.refresh);

      const aluno = await buscarMeuPerfil();

      if (aluno.primeiro_acesso) {
        router.replace("/perfil");
      } else {
        router.replace("/dashboard");
      }
    } catch (error) {
      console.error("ERRO NO LOGIN:", error);

      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível realizar o login.",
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

        <Text style={styles.titulo}>Bem-vindo{"\n"}ao SisProfi</Text>

        <Text style={styles.subtitulo}>Sistema de atendimento acadêmico</Text>
      </View>

      {/* CONTEÚDO */}
      <View style={styles.conteudo}>
        <View style={styles.apresentacao}>
          <Text style={styles.tituloLogin}>Acesse sua conta</Text>

          <Text style={styles.descricao}>
            Informe seus dados para entrar no sistema.
          </Text>
        </View>

        {/* FORMULÁRIO */}
        <View style={styles.formulario}>
          <Text style={styles.label}>Usuário</Text>

          <View style={styles.campo}>
            <Ionicons name="person-outline" size={22} color="#9BBBD8" />

            <TextInput
              style={styles.input}
              placeholder="Informe seu usuário"
              placeholderTextColor="#9BBBD8"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <Text style={styles.label}>Senha</Text>

          <View style={styles.campo}>
            <Ionicons name="lock-closed-outline" size={22} color="#9BBBD8" />

            <TextInput
              style={styles.input}
              placeholder="Informe sua senha"
              placeholderTextColor="#9BBBD8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          {erro ? <Text style={styles.erro}>{erro}</Text> : null}

          <TouchableOpacity
            style={[styles.botao, carregando && { opacity: 0.6 }]}
            onPress={entrar}
            disabled={carregando}
            activeOpacity={0.8}
          >
            <Text style={styles.textoBotao}>
              {carregando ? "Entrando..." : "Entrar"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push("/cadastro")}>
            <Text style={styles.cadastro}>
              Ainda não possui conta?{" "}
              <Text style={styles.linkCadastro}>Cadastre-se</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* RODAPÉ */}
        <View style={styles.rodape}>
          <Text style={styles.textoRodape}>
            Sistema de atendimento acadêmico
          </Text>

          <Text style={styles.textoRodape}>PROUNI E FIES</Text>
        </View>
      </View>
    </ScrollView>
  );
}

/* ESTILOS */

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
    paddingTop: 30,
    paddingBottom: 45,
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
    top: 25,
    opacity: 0.9,
  },

  marca: {
    color: "#FF681D",
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 12,
  },

  titulo: {
    fontSize: 30,
    fontWeight: "900",
    color: "#FFFFFF",
  },

  subtitulo: {
    fontSize: 12,
    color: "#FFFFFF",
    marginTop: 14,
  },

  conteudo: {
    flex: 1,
    marginTop: -12,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 30,
    justifyContent: "space-between",
  },

  apresentacao: {
    marginTop: 20,
  },

  tituloLogin: {
    fontSize: 28,
    fontWeight: "900",
    color: "#064F91",
    textAlign: "center",
  },

  descricao: {
    fontSize: 14,
    color: "#064F91",
    textAlign: "center",
    marginTop: 12,
  },

  formulario: {
    width: "100%",
    marginVertical: 35,
  },

  label: {
    fontSize: 14,
    fontWeight: "700",
    color: "#064F91",
    marginBottom: 8,
  },

  campo: {
    height: 54,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#2E71B8",
    borderRadius: 8,
    paddingHorizontal: 14,
    marginBottom: 22,
  },

  input: {
    flex: 1,
    fontSize: 15,
    color: "#064F91",
    paddingVertical: 0,
    paddingHorizontal: 0,
  },

  botao: {
    width: "100%",
    height: 50,
    backgroundColor: "#FF681D",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
  },

  textoBotao: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 16,
  },

  cadastro: {
    marginTop: 24,
    textAlign: "center",
    color: "#064F91",
    fontSize: 13,
  },

  linkCadastro: {
    color: "#FF681D",
    fontWeight: "800",
  },

  erro: {
    color: "#DC2626",
    marginBottom: 12,
    textAlign: "center",
    fontWeight: "600",
    fontSize: 13,
  },

  rodape: {
    alignItems: "center",
    gap: 5,
    paddingBottom: 10,
  },

  textoRodape: {
    color: "#9BBBD8",
    fontSize: 12,
  },
});
