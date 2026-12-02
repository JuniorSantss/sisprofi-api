import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";

import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from "react-native";

import {
  buscarMeuPerfil,
  buscarDashboardAluno,
  type PerfilAluno,
  type DashboardAluno,
} from "../services/api";

export default function DashboardScreen() {
  const router = useRouter();

  const [aluno, setAluno] = useState<PerfilAluno | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [indicadores, setIndicadores] = useState<DashboardAluno | null>(null);

  useEffect(() => {
    async function carregarDados() {
      try {
        const dados = await buscarMeuPerfil();

        if (dados.primeiro_acesso) {
          router.replace("/perfil");
          return;
        }

        setAluno(dados);
        const dadosDashboard = await buscarDashboardAluno();

        setIndicadores(dadosDashboard);
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados do aluno.",
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, [router]);
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.conteudo}
      showsVerticalScrollIndicator={false}
    >
      {/* CABEÇALHO */}
      <View style={styles.cabecalho}>
        <View style={styles.faixaLaranja} />

        <TouchableOpacity
          onPress={() => router.push("/perfil")}
          style={{
            position: "absolute",
            top: 20,
            right: 20,
            zIndex: 10,
            padding: 5,
          }}
          accessibilityLabel="Meu perfil"
        >
          <Ionicons name="person-circle-outline" size={36} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.textoPrograma}>PROUNI E FIES</Text>

        <Text style={styles.titulo}>Painel do aluno</Text>

        <Text style={styles.subtitulo}>
          Acompanhe seus agendamentos,{"\n"}
          atendimentos e pendências
        </Text>

        <TouchableOpacity
          style={styles.botaoPerfil}
          onPress={() => router.push("/perfil")}
          activeOpacity={0.7}
          accessibilityLabel="Meu perfil"
        >
          <Ionicons name="person-circle-outline" size={36} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* CONTEÚDO PRINCIPAL */}
      <View style={styles.painel}>
        {carregando ? (
          <ActivityIndicator size="large" color="#064F91" />
        ) : erro ? (
          <Text style={styles.textoErro}>{erro}</Text>
        ) : aluno && !aluno.primeiro_acesso ? (
          <>
            {/* SAUDAÇÃO */}
            <View style={styles.saudacao}>
              <Text style={styles.nomeAluno}>
                Olá, {aluno.nome.split(" ")[0]}!
              </Text>

              <Text style={styles.descricao}>
                Bem-vindo ao seu painel de acompanhamento.
              </Text>
            </View>
            {/* INDICADORES */}
            <View style={styles.indicadores}>
              <CardIndicador
                icone="clipboard-outline"
                titulo="Atendimento ativo"
                quantidade={indicadores?.atendimentos_ativos ?? 0}
                cor="#064F91"
              />

              <CardIndicador
                icone="alert-circle-outline"
                titulo="Pendências"
                quantidade={indicadores?.pendencias_abertas ?? 0}
                cor="#FF681D"
              />

              <CardIndicador
                icone="calendar-outline"
                titulo="Agendamentos concluídos"
                quantidade={indicadores?.agendamentos_concluidos ?? 0}
                cor="#3AA765"
              />
            </View>

            {/* ACESSO RÁPIDO */}
            <Text style={styles.tituloSecao}>Acesso rápido</Text>

            <View style={styles.acessosRapidos}>
              <BotaoAcesso
                icone="calendar-outline"
                titulo="Novo agendamento"
                descricao="Agende seu atendimento"
                onPress={() => router.push("/agendamento")}
              />

              <BotaoAcesso
                icone="calendar-number-outline"
                titulo="Meus agendamentos"
                descricao="Acompanhe seus agendamentos"
                onPress={() => router.push("/meus-agendamentos")}
              />

              <BotaoAcesso
                icone="alert-circle-outline"
                titulo="Minhas pendências"
                descricao="Acompanhe suas pendências"
                onPress={() => router.push("/minhas-pendencias")}
              />
            </View>
            {/* AVISO DE PENDÊNCIAS */}
            <View style={styles.avisoPendencias}>
              <Ionicons
                name="information-circle-outline"
                size={26}
                color="#FF681D"
              />

              <View style={styles.textosAviso}>
                <Text style={styles.tituloAviso}>
                  Atenção às suas pendências
                </Text>

                <Text style={styles.descricaoAviso}>
                  Mantenha suas pendências regularizadas para garantir o
                  andamento do seu atendimento.
                </Text>
              </View>
            </View>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

function CardIndicador({
  icone,
  titulo,
  quantidade,
  cor,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  titulo: string;
  quantidade: number;
  cor: string;
}) {
  return (
    <View style={styles.cardIndicador}>
      <Ionicons name={icone} size={26} color={cor} />

      <Text style={[styles.quantidadeIndicador, { color: cor }]}>
        {quantidade}
      </Text>

      <Text style={styles.tituloIndicador}>{titulo}</Text>
    </View>
  );
}

function BotaoAcesso({
  icone,
  titulo,
  descricao,
  onPress,
}: {
  icone: keyof typeof Ionicons.glyphMap;
  titulo: string;
  descricao: string;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.botaoAcesso}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconeAcesso}>
        <Ionicons name={icone} size={25} color="#064F91" />
      </View>

      <View style={styles.textosAcesso}>
        <Text style={styles.tituloAcesso}>{titulo}</Text>

        <Text style={styles.descricaoAcesso}>{descricao}</Text>
      </View>

      <Ionicons name="chevron-forward-outline" size={20} color="#064F91" />
    </TouchableOpacity>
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

  botaoPerfil: {
    position: "absolute",
    top: 20,
    right: 20,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },

  painel: {
    flex: 1,
    marginTop: -12,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 20,
  },

  saudacao: {
    marginBottom: 22,
  },

  nomeAluno: {
    color: "#064F91",
    fontSize: 24,
    fontWeight: "900",
  },

  descricao: {
    color: "#5680A9",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },

  indicadores: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },

  cardIndicador: {
    flex: 1,
    minHeight: 125,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 10,
    backgroundColor: "#F8FBFE",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    paddingVertical: 12,
  },

  quantidadeIndicador: {
    fontSize: 28,
    fontWeight: "900",
    marginVertical: 6,
  },

  tituloIndicador: {
    fontSize: 11,
    fontWeight: "700",
    color: "#064F91",
    textAlign: "center",
    lineHeight: 15,
  },

  tituloSecao: {
    color: "#064F91",
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 14,
  },

  acessosRapidos: {
    gap: 10,
    marginBottom: 24,
  },

  botaoAcesso: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 72,
    borderWidth: 1,
    borderColor: "#5689BD",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
  },

  iconeAcesso: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: "#EAF2FA",
    alignItems: "center",
    justifyContent: "center",
  },

  textosAcesso: {
    flex: 1,
  },

  tituloAcesso: {
    color: "#064F91",
    fontSize: 14,
    fontWeight: "800",
  },

  descricaoAcesso: {
    color: "#5680A9",
    fontSize: 11,
    marginTop: 5,
  },

  avisoPendencias: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 1,
    borderColor: "#FFB58E",
    borderRadius: 10,
    backgroundColor: "#FFF5ED",
    padding: 14,
    marginBottom: 10,
  },

  textosAviso: {
    flex: 1,
  },

  tituloAviso: {
    color: "#064F91",
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 5,
  },

  descricaoAviso: {
    color: "#5680A9",
    fontSize: 12,
    lineHeight: 18,
  },

  textoErro: {
    color: "#DC2626",
    fontSize: 14,
    textAlign: "center",
    marginTop: 20,
  },
});
