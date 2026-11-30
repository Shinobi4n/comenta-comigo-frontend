'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useUserStore } from '@/store/userStore';

// Componente de estrelas
function Estrelas({ nota, onChange, somenteLeitura = false }) {
  return (
    <div className="flex items-center gap-2">
      {[1, 2, 3, 4, 5].map((estrela) => (
        <button
          key={estrela}
          type="button"
          disabled={somenteLeitura}
          onClick={() => onChange?.(estrela)}
          aria-label={`${estrela} ${estrela === 1 ? 'estrela' : 'estrelas'}`}
          className={`text-3xl transition ${
            estrela <= nota
              ? 'text-yellow-400'
              : 'text-slate-300'
          } ${somenteLeitura ? 'cursor-default' : 'hover:scale-110'}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function ObraDetalhesConteudo() {
  const params = useParams();
  const rawId = params?.id;
  const id = Array.isArray(rawId) ? rawId[0] : rawId;

  const queryClient = useQueryClient();

  const usuario = useUserStore((state) => state.usuario);

  // Estados dos comentários
  const [texto, setTexto] = useState('');
  const [avisoComentario, setAvisoComentario] = useState('');
  const [erroComentario, setErroComentario] = useState('');

  // Estados das avaliações
  const [nota, setNota] = useState(0);
  const [avisoAvaliacao, setAvisoAvaliacao] = useState('');
  const [erroAvaliacao, setErroAvaliacao] = useState('');

  // Controle local para impedir avaliações repetidas
  const [jaAvaliouLocal, setJaAvaliouLocal] = useState(false);
  const [historicoLocalVerificado, setHistoricoLocalVerificado] = useState(false);

  // Verifica se o usuário já avaliou neste navegador
  useEffect(() => {
    setHistoricoLocalVerificado(false);
    setJaAvaliouLocal(false);

    if (!usuario?.id || !id) {
      setHistoricoLocalVerificado(true);
      return;
    }

    try {
      const chave = `comenta-comigo-avaliacao-${usuario.id}-${id}`;

      setJaAvaliouLocal(
        localStorage.getItem(chave) === 'true'
      );
    } catch (error) {
      console.error('Erro ao consultar avaliação local:', error);
    }

    setHistoricoLocalVerificado(true);
  }, [usuario?.id, id]);

  // Busca os dados da obra
  const {
    data: obra,
    isLoading: carregandoObra,
    error: erroObra,
  } = useQuery({
    queryKey: ['obra', id],
    queryFn: async () => {
      const response = await api.get(`/obras/${id}`);
      return response.data;
    },
    enabled: !!id,
  });

  // Busca as avaliações da obra
  const {
    data: avaliacoes = [],
    isLoading: carregandoAvaliacoes,
    isError: falhaAvaliacoes,
  } = useQuery({
    queryKey: ['avaliacoes', id],
    queryFn: async () => {
      const response = await api.get(`/obras/${id}/avaliacoes`);
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: !!id,
  });

  // Busca os comentários salvos no banco
  const {
    data: comentarios = [],
    isLoading: carregandoComentarios,
    isError: falhaComentarios,
  } = useQuery({
    queryKey: ['comentarios', id],
    queryFn: async () => {
      const response = await api.get(`/obras/${id}/comentarios`);
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: !!id,
  });

  // Verifica se o usuário já avaliou esta obra
  const jaAvaliouApi = !!usuario?.id && avaliacoes.some(
    (avaliacao) =>
      String(
        avaliacao.usuario?.id ?? avaliacao.usuarioId ?? ''
      ) === String(usuario.id)
  );

  const jaAvaliou = jaAvaliouLocal || jaAvaliouApi;

  // Envia um novo comentário ao back-end
  const adicionarComentario = useMutation({
    mutationFn: async (dados) => {
      return await api.post(`/obras/${id}/comentarios`, dados);
    },

    onSuccess: async () => {
      setTexto('');
      setErroComentario('');
      setAvisoComentario('Comentário publicado com sucesso!');

      await queryClient.invalidateQueries({
        queryKey: ['comentarios', id],
      });
    },

    onError: (error) => {
      setErroComentario(
        error.response?.data?.message ||
        `Não foi possível publicar o comentário${
          error.response
            ? ` (HTTP ${error.response.status})`
            : '. Verifique sua conexão.'
        }`
      );

      setAvisoComentario('');
    },
  });

  // Envia uma nova avaliação ao back-end
  const adicionarAvaliacao = useMutation({
    mutationFn: async (dados) => {
      return await api.post(`/obras/${id}/avaliacoes`, dados);
    },

    onSuccess: async () => {
      setNota(0);
      setErroAvaliacao('');
      setAvisoAvaliacao('Avaliação publicada com sucesso!');

      // Registra que este usuário já avaliou esta obra
      try {
        const chave = `comenta-comigo-avaliacao-${usuario.id}-${id}`;
        localStorage.setItem(chave, 'true');
      } catch (error) {
        console.error('Não foi possível salvar a avaliação localmente:', error);
      }

      setJaAvaliouLocal(true);

      await queryClient.invalidateQueries({
        queryKey: ['avaliacoes', id],
      });
    },

    onError: (error) => {
      setErroAvaliacao(
        error.response?.data?.message ||
        `Não foi possível publicar a avaliação${
          error.response
            ? ` (HTTP ${error.response.status})`
            : '. Verifique sua conexão.'
        }`
      );

      setAvisoAvaliacao('');
    },
  });

  // Função para cadastrar comentário
  async function handleAdicionarComentario(e) {
    e.preventDefault();

    setAvisoComentario('');
    setErroComentario('');

    if (!usuario?.id) {
      setErroComentario(
        'Você precisa entrar na sua conta para comentar.'
      );
      return;
    }

    if (!texto.trim()) {
      setErroComentario(
        'Escreva seu comentário antes de publicar.'
      );
      return;
    }

    await adicionarComentario.mutateAsync({
      texto: texto.trim(),
      usuarioId: usuario.id,
    }).catch(() => {});
  }

  // Função para cadastrar avaliação
  async function handleAdicionarAvaliacao(e) {
    e.preventDefault();

    setAvisoAvaliacao('');
    setErroAvaliacao('');

    if (!usuario?.id) {
      setErroAvaliacao(
        'Você precisa entrar na sua conta para avaliar.'
      );
      return;
    }

    if (!historicoLocalVerificado || carregandoAvaliacoes || falhaAvaliacoes) {
      setErroAvaliacao(
        'Não foi possível verificar seu histórico de avaliações. Tente novamente.'
      );
      return;
    }

    if (jaAvaliou) {
      setErroAvaliacao(
        'Você já avaliou esta obra. Só é permitida uma avaliação por usuário.'
      );
      return;
    }

    if (nota < 1 || nota > 5) {
      setErroAvaliacao(
        'Selecione uma nota de 1 a 5 estrelas.'
      );
      return;
    }

    await adicionarAvaliacao.mutateAsync({
      nota: nota,
      usuarioId: usuario.id,
    }).catch(() => {});
  }

  // Calcula a média das avaliações
  const mediaAvaliacoes = avaliacoes.length > 0
    ? (
        avaliacoes.reduce(
          (total, item) => total + Number(item.nota || 0),
          0
        ) / avaliacoes.length
      ).toFixed(1)
    : '0.0';

  // Carregamento da obra
  if (carregandoObra) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 text-slate-600">
        Carregando detalhes da obra...
      </main>
    );
  }

  // Erro ao carregar a obra
  if (erroObra || !obra) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12">
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          Não foi possível carregar a obra.
        </p>

        <Link
          href="/obras"
          className="mt-4 inline-block text-sm font-semibold text-purple-600 hover:underline"
        >
          ← Voltar para Obras
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">

      <Link
        href="/obras"
        className="mb-6 inline-flex items-center text-sm font-semibold text-purple-600 hover:text-purple-800"
      >
        ← Voltar para o catálogo
      </Link>

      {/* Informações da obra */}
      <section className="flex flex-col gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:p-8">

        {obra.capaUrl ? (
          <img
            src={obra.capaUrl}
            alt={obra.titulo}
            className="h-72 w-48 shrink-0 rounded-2xl border border-slate-200 bg-slate-100 object-cover shadow-sm"
          />
        ) : (
          <div className="flex h-72 w-48 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-xs font-medium text-slate-500">
            Sem capa
          </div>
        )}

        <div className="flex-1">

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
              {obra.tipo}
            </span>

            {obra.anoLancamento && (
              <span className="text-sm font-medium text-slate-500">
                {obra.anoLancamento}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {obra.titulo}
          </h1>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Sinopse
            </h2>

            <p className="mt-2 text-base leading-7 text-slate-700">
              {obra.sinopse || 'Nenhuma sinopse cadastrada para esta obra.'}
            </p>
          </div>

        </div>
      </section>

      {/* Comentários e avaliações */}
      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

        <h2 className="text-xl font-bold text-slate-900">
          Comentários e Resenhas
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Compartilhe sua opinião e leia o que outras pessoas acharam.
        </p>

        {/* Avaliação geral da obra */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">

          <h3 className="text-sm font-bold text-slate-800">
            Avaliação dos usuários
          </h3>

          {carregandoAvaliacoes ? (
            <p className="mt-2 text-sm text-slate-500">
              Carregando avaliações...
            </p>
          ) : falhaAvaliacoes ? (
            <p className="mt-2 text-sm text-rose-600">
              Não foi possível carregar as avaliações.
            </p>
          ) : (
            <div className="mt-3 flex items-center gap-3">

              <span className="text-3xl font-extrabold text-slate-900">
                {mediaAvaliacoes}
              </span>

              <div>
                <Estrelas
                  nota={Math.round(Number(mediaAvaliacoes))}
                  somenteLeitura
                />

                <p className="text-xs text-slate-500">
                  {avaliacoes.length}{' '}
                  {avaliacoes.length === 1
                    ? 'avaliação'
                    : 'avaliações'}
                </p>
              </div>

            </div>
          )}

        </div>

        {/* Formulário de avaliação */}
        <div className="mt-6 rounded-2xl border border-purple-200 bg-purple-50/50 p-5">

          {!historicoLocalVerificado || carregandoAvaliacoes ? (
            <p className="text-sm text-slate-600">
              Verificando avaliações...
            </p>
          ) : falhaAvaliacoes ? (
            <p className="text-sm text-red-600">
              Não foi possível verificar se você já avaliou esta obra.
              Tente novamente mais tarde.
            </p>
          ) : jaAvaliou ? (

            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Obrigado pela sua avaliação!
              </h3>

              <p className="mt-2 text-sm text-slate-600">
                Você já avaliou esta obra. Cada usuário pode enviar
                apenas uma avaliação por obra.
              </p>

              <p className="mt-3 text-sm font-semibold text-green-700">
                Sua avaliação já foi registrada.
              </p>
            </div>

          ) : (

            <>
              <h3 className="text-lg font-bold text-slate-900">
                Avalie esta obra
              </h3>

              <p className="mt-1 text-sm text-slate-600">
                Quantas estrelas você daria para esta obra?
              </p>

              {!usuario?.id && (
                <p className="mt-3 text-sm text-purple-700">
                  Entre na sua conta para avaliar.
                </p>
              )}

              <form
                onSubmit={handleAdicionarAvaliacao}
                className="mt-4"
              >

                <Estrelas
                  nota={nota}
                  onChange={setNota}
                />

                <p className="mt-2 text-sm font-medium text-purple-700">
                  {nota === 0
                    ? 'Selecione sua nota'
                    : `${nota} de 5 estrelas`}
                </p>

                {erroAvaliacao && (
                  <p className="mt-3 text-sm text-red-600">
                    {erroAvaliacao}
                  </p>
                )}

                {avisoAvaliacao && (
                  <p className="mt-3 text-sm text-green-700">
                    {avisoAvaliacao}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={
                    adicionarAvaliacao.isPending ||
                    !usuario?.id
                  }
                  className="mt-4 rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:opacity-60"
                >
                  {adicionarAvaliacao.isPending
                    ? 'Enviando...'
                    : 'Enviar avaliação'}
                </button>

              </form>
            </>
          )}

        </div>

        {/* Mensagens do comentário */}
        {avisoComentario && (
          <p className="mt-4 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-xs font-medium text-purple-800">
            {avisoComentario}
          </p>
        )}

        {erroComentario && (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {erroComentario}
          </p>
        )}

        {/* Formulário de comentário */}
        <form
          onSubmit={handleAdicionarComentario}
          className="mt-6 space-y-4"
        >

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Seu nome / usuário
            </label>

            <input
              type="text"
              value={usuario?.nome || ''}
              readOnly
              placeholder="Entre na sua conta"
              className="w-full rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Seu comentário
            </label>

            <textarea
              rows={4}
              required
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escreva aqui o que você achou da obra..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50/60 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder-slate-400 focus:border-purple-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={adicionarComentario.isPending}
            className="rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
          >
            {adicionarComentario.isPending
              ? 'Publicando...'
              : 'Publicar comentário'}
          </button>

        </form>

        {/* Lista de comentários publicados */}
        <div className="mt-8 space-y-4 border-t border-slate-200 pt-6">

          <h3 className="text-sm font-bold text-slate-800">
            Comentários publicados
          </h3>

          {carregandoComentarios ? (
            <p className="text-sm text-slate-500">
              Carregando comentários...
            </p>
          ) : falhaComentarios ? (
            <p className="text-sm text-rose-600">
              Não foi possível carregar os comentários.
            </p>
          ) : comentarios.length === 0 ? (
            <p className="text-sm text-slate-500">
              Nenhum comentário publicado ainda. Seja a primeira pessoa a comentar!
            </p>
          ) : (
            comentarios.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
              >

                <div className="flex items-center justify-between">

                  <span className="text-sm font-bold text-slate-900">
                    {item.usuario?.nome || 'Usuário'}
                  </span>

                  <span className="text-xs text-slate-500">
                    {item.dataCriacao
                      ? new Date(item.dataCriacao).toLocaleDateString('pt-BR')
                      : ''}
                  </span>

                </div>

                <p className="mt-2.5 text-sm leading-6 text-slate-700">
                  {item.texto}
                </p>

              </article>
            ))
          )}

        </div>

      </section>
    </main>
  );
}

export default function ObraDetalhesPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-4xl px-4 py-12 text-slate-600">
          Carregando detalhes da obra...
        </main>
      }
    >
      <ObraDetalhesConteudo />
    </Suspense>
  );
}
