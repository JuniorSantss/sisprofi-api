import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

type DadosCadastro = {
  cpf: string;
  nome: string;
  contato: string;
  curso: string;
  programa: string;
};

export default function CadastroConcluidoScreen() {
  const router = useRouter();

  const [dados, setDados] = useState<DadosCadastro | null>(null);

  useEffect(() => {
    async function carregarDados() {
      try {
        const resultado = await AsyncStorage.getItem("cadastro_concluido");

        if (resultado) {
          setDados(JSON.parse(resultado));

          await AsyncStorage.removeItem("cadastro_concluido");
        }
      } catch (error) {
        console.error("Erro ao carregar dados do cadastro:", error);
      }
    }

    carregarDados();
  }, []);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* CABEÇALHO */}
      <View style={styles.cabecalho}>
        <View style={styles.faixaLaranja} />

        <Ionicons
          name="school-outline"
          size={100}
          color="#0B5598"
          style={styles.iconeCabecalho}
        />

        <Text style={styles.marca}>PROUNI E FIES</Text>

        <Text style={styles.titulo}>Cadastro do{"\n"}aluno</Text>

        <Text style={styles.subtitulo}>Sistema de atendimento acadêmico</Text>
      </View>

      {/* CONTEÚDO */}
      <View style={styles.conteudo}>
        <View style={styles.circuloSucesso}>
          <Ionicons name="checkmark-circle-outline" size={55} color="#3AA765" />
        </View>

        <Text style={styles.tituloSucesso}>
          Cadastro concluído{"\n"}com sucesso
        </Text>

        <Text style={styles.descricao}>
          Seus dados foram cadastrados com sucesso no sistema.
        </Text>

        {/* DADOS DO ALUNO */}
        <View style={styles.cardDados}>
          <CampoDado
            icone="person-outline"
            label="CPF"
            valor={dados?.cpf || "-"}
          />

          <CampoDado
            icone="person-outline"
            label="Nome completo"
            valor={dados?.nome || "-"}
          />

          <CampoDado
            icone="call-outline"
            label="Contato"
            valor={dados?.contato || "-"}
          />

          <CampoDado
            icone="school-outline"
            label="Curso"
            valor={dados?.curso || "-"}
          />

          <CampoDado
            icone="book-outline"
            label="Programa(s)"
            valor={dados?.programa || "-"}
            ultimo
          />
        </View>

        {/* BOTÃO LOGIN */}
        <TouchableOpacity
          style={styles.botao}
          activeOpacity={0.8}
          onPress={() => router.replace("/")}
        >
          <Text style={styles.textoBotao}>Ir para login</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

/* COMPONENTE DOS DADOS */

function CampoDado({
  icone,
  label,
  valor,
  ultimo = false,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  label: string;
  valor: string;
  ultimo?: boolean;
}) {
  return (
    <View style={styles.campoDado}>
      <Ionicons name={icone} size={24} color="#9BBBD8" />

      <View style={[styles.informacao, !ultimo && styles.divisoria]}>
        <Text style={styles.label}>{label}</Text>

        <Text style={styles.valor}>{valor}</Text>
      </View>
    </View>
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
    alignItems: "center",
    justifyContent: "space-between",
  },

  circuloSucesso: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#E8F7E4",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },

  tituloSucesso: {
    fontSize: 25,
    fontWeight: "900",
    color: "#064F91",
    textAlign: "center",
  },

  descricao: {
    fontSize: 12,
    color: "#064F91",
    textAlign: "center",
    marginTop: 14,
    marginBottom: 18,
  },

  cardDados: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#2E71B8",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },

  campoDado: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  informacao: {
    flex: 1,
    paddingVertical: 14,
  },

  divisoria: {
    borderBottomWidth: 1,
    borderBottomColor: "#9BBBD8",
  },

  label: {
    fontSize: 12,
    fontWeight: "800",
    color: "#064F91",
  },

  valor: {
    fontSize: 13,
    color: "#064F91",
    marginTop: 4,
  },

  botao: {
    width: "100%",
    height: 48,
    backgroundColor: "#FF681D",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },

  textoBotao: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
  },
});
