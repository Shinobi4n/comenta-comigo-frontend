'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/services/api';

export default function HomePage() {
  const [obraDestaque, setObraDestaque] = useState(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    async function buscarObraDestaque() {
      try {
        const response = await api.get('/obras');

        const obras = response.data;

        if (!Array.isArray(obras) || obras.length === 0) {
          setObraDestaque(null);
          return;
        }

        // Recupera o ID da última obra exibida
        const ultimaObra = localStorage.getItem(
          'ultimaObraDestaque'
        );

        // Evita repetir a última obra, quando possível
        let obrasDisponiveis = obras.filter(
          (obra) => String(obra.id) !== ultimaObra
        );

        // Se só existir uma obra, ela poderá ser exibida novamente
        if (obrasDisponiveis.length === 0) {
          obrasDisponiveis = obras;
        }

        // Escolhe uma obra aleatória
        const indiceAleatorio = Math.floor(
          Math.random() * obrasDisponiveis.length
        );

        const escolhida = obrasDisponiveis[indiceAleatorio];

        setObraDestaque(escolhida);

        // Salva o ID para evitar repetição no próximo acesso
        localStorage.setItem(
          'ultimaObraDestaque',
          String(escolhida.id)
        );

      } catch (error) {
        console.error(
          'Erro ao buscar obra em destaque:',
          error
        );

        setObraDestaque(null);
      } finally {
        setCarregando(false);
      }
    }

    buscarObraDestaque();
  }, []);

  return (
    <div className="pagina-inicial">
      <main className="home-container mx-auto max-w-5xl px-4 py-12 sm:px-6">

        {/* Banner principal */}
        <section className="home-banner">

          <span className="home-banner-etiqueta">
            Comunidade de Leitura &amp; Cultura
          </span>

          <h1 className="obras">
            Descubra obras e{' '}
            <span className="comunidade">
              comente com a comunidade
            </span>
          </h1>

          <p className="home-banner-descricao mt-4 max-w-2xl text-base leading-relaxed">
            Um espaço leve e agradável para explorar livros,
            filmes e séries, ler sinopses com conforto e
            registrar suas resenhas e notas.
          </p>

          <div className="home-banner-acoes mt-8 flex flex-wrap items-center gap-4">

            <Link
              href="/obras"
              className="home-botao-catalogo rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              Explorar catálogo de obras
            </Link>

            {obraDestaque && (
              <Link
                href={`/obras/${obraDestaque.id}`}
                className="botaodestaque rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition"
              >
                Ver obra em destaque
              </Link>
            )}

          </div>
        </section>

        {/* Cards informativos */}
        <section className="home-cards-container mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">

          {/* Card catálogo */}
          <article className="home-card-catalogo">

            <h2 className="home-card-catalogo-titulo text-base font-bold">
              Catálogo Organizado
            </h2>

            <p className="home-card-catalogo-descricao mt-2 text-sm leading-relaxed">
              Consulte, cadastre e gerencie obras com
              visualização limpa de capa, ano de lançamento
              e categoria.
            </p>

            <Link
              href="/obras"
              className="home-card-catalogo-link mt-4 inline-block text-xs font-semibold"
            >
              Acessar catálogo →
            </Link>

          </article>

          {/* Card leitura */}
          <article className="home-card-leitura">

            <h2 className="home-card-leitura-titulo text-base font-bold">
              Leitura Confortável
            </h2>

            <p className="home-card-leitura-descricao mt-2 text-sm leading-relaxed">
              Página de detalhes pensada para leitura agradável
              de sinopses e resenhas sem cansaço visual.
            </p>

            {obraDestaque && (
              <Link
                href={`/obras/${obraDestaque.id}`}
                className="home-card-leitura-link mt-4 inline-block text-xs font-semibold"
              >
                Ver exemplo de obra →
              </Link>
            )}

            {carregando && (
              <p className="home-card-leitura-carregando mt-4 text-xs">
                Carregando obra...
              </p>
            )}

          </article>

          {/* Card resenhas */}
          <article className="home-card-resenhas">

            <h2 className="home-card-resenhas-titulo text-base font-bold">
              Resenhas e Notas
            </h2>

            <p className="home-card-resenhas-descricao mt-2 text-sm leading-relaxed">
              Avalie de 1 a 5 estrelas e troque impressões
              com outros leitores e espectadores.
            </p>

          </article>

        </section>

        {/* Obra selecionada */}
        {obraDestaque && (
          <section className="home-obra-destaque mt-10">

            <span className="home-obra-etiqueta">
              Destaque aleatório
            </span>

            <h2 className="home-obra-titulo mt-2 text-xl font-bold">
              {obraDestaque.titulo}
            </h2>

            <p className="home-obra-descricao mt-2 text-sm">
              Uma obra selecionada do nosso catálogo para você
              descobrir e compartilhar sua opinião.
            </p>

            <Link
              href={`/obras/${obraDestaque.id}`}
              className="home-obra-link mt-4 inline-block text-sm font-semibold"
            >
              Conhecer esta obra →
            </Link>

          </section>
        )}


        {
          !carregando && !obraDestaque && (
            <p className="mt-10 text-center text-sm text-slate-500">
              Nenhuma obra cadastrada no momento.
              Explore novamente em breve!
            </p>
          )
        }

      </main>
    </div>
  );

}


